-- B10: 参加予定は持たず、活動の受付時間内に本人が出席を記録する。
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  location text not null default '' check (char_length(location) <= 200),
  department_id text references public.departments(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  cancelled boolean not null default false,
  created_by uuid not null default auth.uid() references public.members(id),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and isfinite(starts_at) and isfinite(ends_at))
);
create index activities_department_start_idx on public.activities(department_id, starts_at);
create index activities_start_idx on public.activities(starts_at, id);
create index activities_creator_idx on public.activities(created_by);

create table public.activity_attendance (
  activity_id uuid not null references public.activities(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  attended_at timestamptz not null default clock_timestamp(),
  primary key(activity_id, member_id)
);
create index activity_attendance_member_idx on public.activity_attendance(member_id, activity_id);
alter table public.activities enable row level security;
alter table public.activity_attendance enable row level security;
revoke all on public.activities, public.activity_attendance from public, anon, authenticated;
grant all on public.activities, public.activity_attendance to service_role;
grant select on public.activities, public.activity_attendance to authenticated;
grant insert(title,description,location,department_id,starts_at,ends_at,cancelled),
  update(title,description,location,starts_at,ends_at,cancelled) on public.activities to authenticated;

create function private.can_manage_activity(department text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.has_role('operations_lead') or public.can_operate_department(department);
$$;
create function private.can_view_activity(department text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select private.is_active_member() and (department is null
    or private.can_read_department(department) or private.can_manage_activity(department));
$$;
revoke all on function private.can_manage_activity(text), private.can_view_activity(text) from public, anon;
grant execute on function private.can_manage_activity(text), private.can_view_activity(text) to authenticated;

create policy activities_read on public.activities for select to authenticated
  using (private.can_view_activity(department_id));
create policy activities_create on public.activities for insert to authenticated
  with check (created_by = (select auth.uid()) and private.can_manage_activity(department_id));
create policy activities_edit on public.activities for update to authenticated
  using (private.can_manage_activity(department_id)) with check (private.can_manage_activity(department_id));
create policy attendance_self_read on public.activity_attendance for select to authenticated
  using (member_id = (select auth.uid()) and (select private.is_active_member()) and exists (
    select 1 from public.activities a where a.id = activity_id
  ));

-- 時刻・本人IDの偽装と、活動中止／編集との競合を防ぐ。直接INSERTは許可しない。
create function private.record_attendance(target uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare activity public.activities; recorded timestamptz; server_now timestamptz;
begin
  if auth.uid() is null or not private.is_active_member() then
    raise exception 'Attendance access denied' using errcode = '42501';
  end if;
  select * into activity from public.activities where id = target for update;
  if not found or not private.can_view_activity(activity.department_id) then
    raise exception 'Attendance access denied' using errcode = '42501';
  end if;
  -- 成功した要求の再送では、受付終了後も同じ記録を返す。
  select attended_at into recorded from public.activity_attendance
    where activity_id = target and member_id = auth.uid();
  if found then return recorded; end if;
  server_now := clock_timestamp();
  if activity.cancelled or server_now < activity.starts_at or server_now >= activity.ends_at then
    raise exception 'Attendance is closed' using errcode = '22023';
  end if;
  insert into public.activity_attendance(activity_id, member_id, attended_at)
    values(target, auth.uid(), server_now) returning attended_at into recorded;
  return recorded;
end;
$$;

-- 管理画面に必要な表示名・記録時刻だけを返し、メールや全会員名簿は公開しない。
create function private.activity_roster(target uuid)
returns table(member_id uuid, display_name text, attended_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare department text;
begin
  select department_id into department from public.activities where id = target;
  if not found or auth.uid() is null or not private.can_manage_activity(department) then
    raise exception 'Roster access denied' using errcode = '42501';
  end if;
  return query select m.id, m.display_name, a.attended_at
    from public.activity_attendance a join public.members m on m.id = a.member_id
    where a.activity_id = target order by a.attended_at, m.id;
end;
$$;
revoke all on function private.record_attendance(uuid), private.activity_roster(uuid) from public, anon;
grant execute on function private.record_attendance(uuid), private.activity_roster(uuid) to authenticated;

create function public.record_attendance(target uuid) returns timestamptz
language sql security invoker set search_path = '' as $$ select private.record_attendance(target); $$;
create function public.activity_roster(target uuid)
returns table(member_id uuid, display_name text, attended_at timestamptz)
language sql stable security invoker set search_path = '' as $$ select * from private.activity_roster(target); $$;
revoke all on function public.record_attendance(uuid), public.activity_roster(uuid) from public, anon;
grant execute on function public.record_attendance(uuid), public.activity_roster(uuid) to authenticated;

comment on table public.activity_attendance is 'B10: 本人による当日の出席。参加予定・欠席理由・位置情報は保存しない。';
