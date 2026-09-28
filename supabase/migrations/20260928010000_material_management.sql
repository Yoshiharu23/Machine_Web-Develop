-- B07前半：資料管理。Drive接続は管理者確認待ちのため、新規資料は確認待ちで作成する。
alter table public.materials
  add column revision integer not null default 1 check (revision > 0),
  add column source_status text not null default 'pending' check (source_status in ('pending', 'verified'));
drop policy material_read on public.materials;
create policy material_read on public.materials for select to authenticated using (
  deleted_at is null and source_status = 'verified'
  and exists(select 1 from public.access_resources r where r.id = materials.id));

create table public.material_audit (
  id uuid primary key default gen_random_uuid(), occurred_at timestamptz not null default now(),
  actor_id uuid not null, material_id uuid not null, request_id uuid not null,
  action text not null, outcome text not null check (outcome in ('success', 'rejected')),
  code text not null, reason text not null check (char_length(reason) between 1 and 500),
  before_revision integer, after_revision integer
);
create table public.material_requests (
  actor_id uuid not null, request_id uuid not null, material_id uuid not null,
  fingerprint text not null, result jsonb not null, created_at timestamptz not null default now(),
  primary key(actor_id, request_id)
);
alter table public.material_audit enable row level security;
alter table public.material_requests enable row level security;
-- Supabaseのデフォルト権限も消し、管理用キーからの監査改ざん・削除を許可しない。
revoke all on public.material_audit, public.material_requests from public, anon, authenticated, service_role;
grant select, insert on public.material_audit to service_role;
grant all on public.material_requests to service_role;

-- SECURITY DEFINERから使う明示判定。現在の会員資格・担当・閲覧ACLの両方を確認する。
create function private.can_manage_material_scope(department text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role('operations_lead') or (department is not null and private.has_role('operator') and exists(
    select 1 from public.operator_department_scopes where member_id = (select auth.uid()) and department_id = department));
$$;
create function private.can_read_material_acl(resource uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_active_member() and exists(select 1 from public.access_resources r where r.id = resource and (
    r.visibility = 'members' or (r.visibility = 'department' and private.can_read_department(r.department_id))
    or (r.visibility = 'confidential' and exists(select 1 from public.resource_grants g where g.resource_id = r.id and g.member_id = (select auth.uid())))));
$$;
revoke all on function private.can_manage_material_scope(text), private.can_read_material_acl(uuid) from public;

-- 管理画面だけで確認待ち・非表示も読む。担当と閲覧許可のない資料は件数にも含めない。
create function public.list_managed_materials(page_number integer default 0, target_id uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare items jsonb; total integer;
begin
  if not (private.has_role('operator') or private.has_role('operations_lead')) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if page_number is null or page_number < 0 or page_number > 10000 then raise exception 'Invalid page' using errcode = '22023'; end if;
  select count(*) into total from public.materials m where (target_id is null or m.id = target_id)
    and private.can_manage_material_scope(m.managed_department_id) and private.can_read_material_acl(m.id);
  select coalesce(jsonb_agg(row_data order by updated_at desc, id), '[]') into items from (
    select m.id, m.updated_at, to_jsonb(m) || jsonb_build_object('visibility', r.visibility,
      'department_ids', coalesce((select jsonb_agg(d.department_id order by d.department_id) from public.material_departments d where d.material_id = m.id), '[]')) as row_data
    from public.materials m join public.access_resources r on r.id = m.id
    where (target_id is null or m.id = target_id) and private.can_manage_material_scope(m.managed_department_id) and private.can_read_material_acl(m.id)
    order by m.updated_at desc, m.id limit 20 offset page_number * 20
  ) rows;
  return jsonb_build_object('items', items, 'total', total);
end;
$$;
revoke all on function public.list_managed_materials(integer,uuid) from public, anon;
grant execute on function public.list_managed_materials(integer,uuid) to authenticated;

create function public.mutate_material(
  request_id uuid, target_id uuid, operation text, expected_revision integer,
  metadata jsonb, visibility text, reason text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid(); old_row public.materials%rowtype; new_row public.materials%rowtype;
  old_visibility text; owner_department text; classification text[]; input_tags text[];
  saved public.material_requests%rowtype; fingerprint text; result jsonb; error_code text;
begin
  if actor is null then raise exception 'Unauthenticated' using errcode = '42501'; end if;
  -- 同じ送信IDを直列化。再送でも現在の権限は必ず確認する。
  if request_id is null or target_id is null then return jsonb_build_object('ok', false, 'code', 'invalid'); end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text || request_id::text, 0));
  fingerprint := encode(sha256(convert_to(jsonb_build_object('id', target_id, 'operation', operation,
    'revision', expected_revision, 'metadata', metadata, 'visibility', visibility, 'reason', reason)::text, 'UTF8')), 'hex');
  begin
    if operation is null or operation not in ('create', 'update', 'hide', 'restore')
      or reason is null or char_length(btrim(reason)) not between 1 and 500 then
      raise exception 'Invalid input' using errcode = '22023';
    end if;
    if not (private.has_role('operator') or private.has_role('operations_lead')) then
      raise exception 'Forbidden' using errcode = '42501';
    end if;
    select * into old_row from public.materials where id = target_id for update;
    if old_row.id is not null then
      if not private.can_manage_material_scope(old_row.managed_department_id) or not private.can_read_material_acl(target_id) then
        raise exception 'Forbidden' using errcode = '42501';
      end if;
    elsif operation <> 'create' then raise exception 'Not found' using errcode = 'P0002';
    end if;
    if operation = 'create' then
      owner_department := metadata->>'managed_department_id';
      if not private.can_manage_material_scope(owner_department) then raise exception 'Forbidden' using errcode = '42501'; end if;
    else owner_department := old_row.managed_department_id;
    end if;
    select * into saved from public.material_requests r where r.actor_id = actor and r.request_id = mutate_material.request_id;
    if found then
      if saved.fingerprint <> fingerprint then raise exception 'Request reused' using errcode = '40001'; end if;
      return saved.result;
    end if;
    if operation = 'create' then
      if old_row.id is not null or expected_revision is distinct from 0 then raise exception 'Conflict' using errcode = '40001'; end if;
    elsif expected_revision is distinct from old_row.revision then raise exception 'Conflict' using errcode = '40001';
    end if;
    if operation in ('create', 'update') then
      if jsonb_typeof(metadata) is distinct from 'object'
        or metadata - array['title','description','file_url','file_type','academic_year','category_id','tags','department_ids','managed_department_id'] <> '{}'::jsonb
        or not metadata ?& array['title','description','file_url','file_type','academic_year','category_id','tags','department_ids','managed_department_id'] then
        raise exception 'Invalid metadata' using errcode = '22023';
      end if;
      if exists(select 1 from unnest(array['title','description','file_url','file_type','category_id']) k where jsonb_typeof(metadata->k) is distinct from 'string')
        or jsonb_typeof(metadata->'tags') is distinct from 'array' or jsonb_typeof(metadata->'department_ids') is distinct from 'array'
        or jsonb_typeof(metadata->'academic_year') not in ('number','null')
        or jsonb_typeof(metadata->'managed_department_id') not in ('string','null') then raise exception 'Invalid types' using errcode = '22023'; end if;
      if exists(select 1 from jsonb_array_elements(metadata->'tags') t where jsonb_typeof(t) <> 'string')
        or exists(select 1 from jsonb_array_elements(metadata->'department_ids') d where jsonb_typeof(d) <> 'string') then raise exception 'Invalid array' using errcode = '22023'; end if;
      classification := array(select jsonb_array_elements_text(metadata->'department_ids'));
      input_tags := array(select jsonb_array_elements_text(metadata->'tags'));
      if metadata->>'managed_department_id' is distinct from owner_department then raise exception 'Cannot move scope' using errcode = '42501'; end if;
      if visibility is null or visibility not in ('members', 'department', 'confidential') then raise exception 'Invalid visibility' using errcode = '22023'; end if;
      if visibility = 'department' and (owner_department is null or not private.can_read_department(owner_department)) then raise exception 'Forbidden' using errcode = '42501'; end if;
      if operation = 'create' then
        insert into public.access_resources(id, visibility, department_id) values(target_id, visibility, case when visibility = 'department' then owner_department end);
        if visibility = 'confidential' then insert into public.resource_grants(resource_id, member_id) values(target_id, actor); end if;
        insert into public.materials(id,title,description,file_url,file_type,academic_year,category_id,tags,managed_department_id,created_by,updated_by)
          values(target_id,metadata->>'title',metadata->>'description',metadata->>'file_url',metadata->>'file_type',
            (metadata->>'academic_year')::integer,metadata->>'category_id',input_tags,owner_department,actor,actor) returning * into new_row;
      else
        select r.visibility into old_visibility from public.access_resources r where r.id = target_id;
        if visibility <> old_visibility then raise exception 'ACL changes deferred' using errcode = '42501'; end if;
        if old_row.deleted_at is not null then raise exception 'Restore first' using errcode = '40001'; end if;
        update public.materials set title=metadata->>'title',description=metadata->>'description',file_url=metadata->>'file_url',
          file_type=metadata->>'file_type',academic_year=(metadata->>'academic_year')::integer,category_id=metadata->>'category_id',tags=input_tags,
          updated_by=actor,revision=revision+1,
          source_status=case when file_url is distinct from metadata->>'file_url' or file_type is distinct from metadata->>'file_type' then 'pending' else source_status end
          where id=target_id returning * into new_row;
      end if;
      delete from public.material_departments where material_id=target_id;
      insert into public.material_departments(material_id,department_id) select target_id, unnest(classification);
    else
      if (operation = 'hide' and old_row.deleted_at is not null) or (operation = 'restore' and old_row.deleted_at is null) then raise exception 'Conflict' using errcode = '40001'; end if;
      update public.materials set deleted_at=case when operation='hide' then clock_timestamp() end,
        deleted_by=case when operation='hide' then actor end, updated_by=actor,revision=revision+1
        where id=target_id returning * into new_row;
    end if;
    result := jsonb_build_object('ok',true,'id',target_id,'revision',new_row.revision);
    insert into public.material_requests(actor_id,request_id,material_id,fingerprint,result) values(actor,request_id,target_id,fingerprint,result);
    insert into public.material_audit(actor_id,material_id,request_id,action,outcome,code,reason,before_revision,after_revision)
      values(actor,target_id,request_id,operation,'success','ok',btrim(reason),old_row.revision,new_row.revision);
    return result;
  exception when others then
    error_code := case sqlstate when '42501' then 'forbidden' when 'P0002' then 'not_found' when '40001' then 'conflict' when '23505' then 'duplicate' else 'invalid' end;
    -- サブトランザクションを戻した後に拒否結果だけを記録。本文・URL・秘密値は記録しない。
    insert into public.material_audit(actor_id,material_id,request_id,action,outcome,code,reason)
      values(actor,target_id,request_id,case when operation in ('create','update','hide','restore') then operation else 'invalid' end,'rejected',error_code,'Rejected request');
    return jsonb_build_object('ok',false,'code',error_code);
  end;
end;
$$;
revoke all on function public.mutate_material(uuid,uuid,text,integer,jsonb,text,text) from public, anon;
grant execute on function public.mutate_material(uuid,uuid,text,integer,jsonb,text,text) to authenticated;
