-- B04: JWTのユーザーメタデータに役割を保存せず、毎回現在のDB状態で判断する。
alter table public.members drop constraint members_status_check;
alter table public.members add constraint members_status_check check (status in ('active', 'suspended', 'withdrawn'));

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.is_active_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.members where id = (select auth.uid()) and status = 'active');
$$;
create function private.has_role(requested text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_active_member() and exists(
    select 1 from public.member_operation_roles where member_id = (select auth.uid()) and role = requested);
$$;
create function private.can_read_department(requested text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_active_member() and (
    exists(select 1 from public.department_memberships where member_id = (select auth.uid()) and department_id = requested)
    or ((private.has_role('operator') or private.has_role('operations_lead')) and
      exists(select 1 from public.operator_department_scopes where member_id = (select auth.uid()) and department_id = requested))
  );
$$;
revoke all on function private.is_active_member(), private.has_role(text), private.can_read_department(text) from public;
grant execute on function private.is_active_member(), private.has_role(text), private.can_read_department(text) to authenticated;

create policy member_self_read on public.members for select to authenticated
  using (id = (select auth.uid()) and (select private.is_active_member()));
create policy member_self_edit on public.members for update to authenticated
  using (id = (select auth.uid()) and (select private.is_active_member()))
  with check (id = (select auth.uid()) and status = 'active');
-- UPDATEテーブル権限を与えず、表示名の列だけを許可する。
grant update (display_name) on public.members to authenticated;
create policy membership_self_read on public.department_memberships for select to authenticated
  using (member_id = (select auth.uid()) and (select private.is_active_member()));
create policy role_self_read on public.member_operation_roles for select to authenticated
  using (member_id = (select auth.uid()) and (select private.is_active_member()));
create policy scope_self_read on public.operator_department_scopes for select to authenticated
  using (member_id = (select auth.uid()) and (select private.is_active_member()));

-- 資料本文とは独立したACL。B06以降のコンテンツがこのIDを参照する。
create table public.access_resources (
  id uuid primary key default gen_random_uuid(),
  visibility text not null check (visibility in ('members', 'department', 'confidential')),
  department_id text references public.departments(id),
  check ((visibility = 'department' and department_id is not null) or (visibility <> 'department' and department_id is null))
);
create table public.resource_grants (
  resource_id uuid not null references public.access_resources(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  primary key(resource_id, member_id)
);
create index resource_grants_member_idx on public.resource_grants(member_id);
alter table public.access_resources enable row level security;
alter table public.resource_grants enable row level security;
revoke all on public.access_resources, public.resource_grants from anon, authenticated;
grant select on public.access_resources, public.resource_grants to anon, authenticated;
grant all on public.access_resources, public.resource_grants to service_role;
create policy grants_self_read on public.resource_grants for select to authenticated
  using (member_id = (select auth.uid()) and (select private.is_active_member()));
create policy resource_read on public.access_resources for select to authenticated using (
  (select private.is_active_member()) and (
    visibility = 'members'
    or (visibility = 'department' and private.can_read_department(department_id))
    or (visibility = 'confidential' and exists(select 1 from public.resource_grants
      where resource_id = access_resources.id and member_id = (select auth.uid())))
  )
);

-- 自分の運用可否だけを返す。閲覧許可には使わない。
create function public.can_operate_department(department text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from public.departments where id = department) and (
    private.has_role('operations_lead') or (private.has_role('operator') and exists(
      select 1 from public.operator_department_scopes where member_id = (select auth.uid()) and department_id = department)));
$$;
revoke all on function public.can_operate_department(text) from public, anon;
grant execute on function public.can_operate_department(text) to authenticated;

create table public.access_audit (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  actor text not null,
  member_id uuid not null,
  action text not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  before_state jsonb,
  after_state jsonb
);
alter table public.access_audit enable row level security;
revoke all on public.access_audit from public, anon, authenticated;
grant select, insert on public.access_audit to service_role;

-- 開発者専用。会員資格・所属・役割・担当を一括変更し、監査記録を同一トランザクションに残す。
create function public.configure_member(
  member_id uuid, display_name text, member_status text, departments text[],
  operation_role text, scopes text[], reason text
) returns void language plpgsql security definer set search_path = '' as $$
declare previous jsonb;
begin
  if reason is null or char_length(btrim(reason)) not between 1 and 500 then
    raise exception 'Reason required' using errcode = '22023';
  end if;
  if operation_role is not null and operation_role not in ('operator', 'operations_lead') then
    raise exception 'Invalid role' using errcode = '22023';
  end if;
  if departments is null or scopes is null or (operation_role is null and cardinality(scopes) > 0) then
    raise exception 'Invalid scope' using errcode = '22023';
  end if;
  -- 同じ会員に対する変更を直列化する。
  perform 1 from auth.users where id = member_id for update;
  select jsonb_build_object('member', to_jsonb(m),
    'departments', (select jsonb_agg(department_id) from public.department_memberships d where d.member_id = m.id),
    'roles', (select jsonb_agg(role) from public.member_operation_roles r where r.member_id = m.id),
    'scopes', (select jsonb_agg(department_id) from public.operator_department_scopes s where s.member_id = m.id))
    into previous from public.members m where m.id = configure_member.member_id;
  insert into public.members(id, display_name, status) values(member_id, display_name, member_status)
    on conflict(id) do update set display_name = excluded.display_name, status = excluded.status;
  delete from public.department_memberships d where d.member_id = configure_member.member_id;
  insert into public.department_memberships select member_id, unnest(departments);
  delete from public.member_operation_roles r where r.member_id = configure_member.member_id;
  if operation_role is not null then insert into public.member_operation_roles values(member_id, operation_role); end if;
  delete from public.operator_department_scopes s where s.member_id = configure_member.member_id;
  insert into public.operator_department_scopes select member_id, unnest(scopes);
  insert into public.access_audit(actor, member_id, action, reason, before_state, after_state)
    values('developer:Yoshiharu23', member_id, 'configure_member', reason, previous,
      jsonb_build_object('status', member_status, 'display_name', display_name, 'departments', departments, 'role', operation_role, 'scopes', scopes));
end;
$$;
revoke all on function public.configure_member(uuid,text,text,text[],text,text[],text) from public, anon, authenticated;
grant execute on function public.configure_member(uuid,text,text,text[],text,text[],text) to service_role;
