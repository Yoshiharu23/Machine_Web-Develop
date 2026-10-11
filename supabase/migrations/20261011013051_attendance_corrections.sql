-- 出席の本人取消・終了後の運用訂正。既存の出席行はそのまま保持する。
create table public.attendance_audit (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  member_id uuid not null references public.members(id),
  actor_id uuid not null references public.members(id),
  request_id uuid not null,
  fingerprint text not null,
  operation text not null check (operation in ('attend','cancel','correct')),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  before_attended_at timestamptz,
  after_attended_at timestamptz,
  revision integer not null check (revision > 0),
  occurred_at timestamptz not null default clock_timestamp(),
  unique(actor_id,request_id),
  unique(activity_id,member_id,revision)
);
create index attendance_audit_member_idx on public.attendance_audit(member_id,activity_id);
create index attendance_audit_time_idx on public.attendance_audit(activity_id,occurred_at desc,id);
alter table public.attendance_audit enable row level security;
revoke all on public.attendance_audit from public, anon, authenticated;
grant all on public.attendance_audit to service_role;
grant select on public.attendance_audit to authenticated;
create policy attendance_audit_read on public.attendance_audit for select to authenticated using (
  private.is_active_member() and exists(select 1 from public.activities a where a.id=activity_id
    and ((member_id=(select auth.uid()) and private.can_view_activity(a.department_id)) or private.can_manage_activity(a.department_id)))
);
-- 送信IDを持たない旧RPCによる、取消後の遅延再登録を防ぐ。
revoke all on function public.record_attendance(uuid), private.record_attendance(uuid) from authenticated;

create function private.attendance_eligible(target uuid, subject uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.members m cross join public.activities a
    where m.id=subject and a.id=target and m.status='active' and (
      a.department_id is null
      or exists(select 1 from public.department_memberships d where d.member_id=m.id and d.department_id=a.department_id)
      or exists(select 1 from public.member_operation_roles r where r.member_id=m.id and r.role='operations_lead')
      or (exists(select 1 from public.member_operation_roles r where r.member_id=m.id and r.role='operator')
        and exists(select 1 from public.operator_department_scopes s where s.member_id=m.id and s.department_id=a.department_id))));
$$;
revoke all on function private.attendance_eligible(uuid,uuid) from public,anon,authenticated;

create function private.change_attendance(request_id uuid,target uuid,subject uuid,expected_revision integer,operation text,reason text,corrected_at timestamptz)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.activities; old_time timestamptz; new_time timestamptz; version integer; sig text; replay public.attendance_audit; explanation text; server_now timestamptz;
begin
  if auth.uid() is null or not private.is_active_member() then raise exception 'Attendance access denied' using errcode='42501'; end if;
  if request_id is null or target is null or subject is null or expected_revision is null or expected_revision<0
    or operation is null or operation not in ('attend','cancel','correct') then raise exception 'Invalid attendance request' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || request_id::text, 19));
  select * into a from public.activities where id=target for update;
  if not found then raise exception 'Attendance access denied' using errcode='42501'; end if;
  if operation='correct' then
    if not private.can_manage_activity(a.department_id) then raise exception 'Attendance access denied' using errcode='42501'; end if;
    if reason is null or char_length(btrim(reason)) not between 1 and 500 then raise exception 'Correction reason required' using errcode='22023'; end if;
    explanation:=btrim(reason);
  else
    if subject<>auth.uid() or not private.can_view_activity(a.department_id) then raise exception 'Attendance access denied' using errcode='42501'; end if;
    if corrected_at is not null then raise exception 'Cannot supply own attendance time' using errcode='22023'; end if;
    explanation:=case when operation='attend' then '本人による出席' else '本人による誤操作の取消' end;
  end if;
  sig:=md5(jsonb_build_object('target',target,'subject',subject,'revision',expected_revision,'operation',operation,'reason',reason,'time',corrected_at)::text);
  select * into replay from public.attendance_audit h where h.actor_id=auth.uid() and h.request_id=change_attendance.request_id;
  if found then
    if replay.fingerprint<>sig then raise exception 'Request reused with different input' using errcode='22023'; end if;
    return jsonb_build_object('attended_at',replay.after_attended_at,'revision',replay.revision);
  end if;
  select coalesce(max(h.revision),0) into version from public.attendance_audit h where h.activity_id=target and h.member_id=subject;
  if version<>expected_revision then raise exception 'Attendance revision conflict' using errcode='40001'; end if;
  select attended_at into old_time from public.activity_attendance where activity_id=target and member_id=subject;
  server_now:=clock_timestamp();
  if operation='attend' then
    if a.cancelled or server_now<a.starts_at or server_now>=a.ends_at or old_time is not null then raise exception 'Attendance is closed or recorded' using errcode='22023'; end if;
    new_time:=server_now;
  elsif operation='cancel' then
    if server_now>=a.ends_at or old_time is null then raise exception 'Cancellation is closed or not recorded' using errcode='22023'; end if;
    new_time:=null;
  else
    if server_now<a.ends_at then raise exception 'Correction opens after activity ends' using errcode='22023'; end if;
    if corrected_at is not null and (not isfinite(corrected_at) or corrected_at<a.starts_at or corrected_at>=a.ends_at or a.cancelled
      or not private.attendance_eligible(target,subject)) then raise exception 'Invalid correction target or time' using errcode='22023'; end if;
    if old_time is null and corrected_at is null then raise exception 'No attendance to remove' using errcode='22023'; end if;
    new_time:=corrected_at;
  end if;
  if new_time is null then delete from public.activity_attendance where activity_id=target and member_id=subject;
  else insert into public.activity_attendance(activity_id,member_id,attended_at) values(target,subject,new_time)
    on conflict(activity_id,member_id) do update set attended_at=excluded.attended_at;
  end if;
  insert into public.attendance_audit(activity_id,member_id,actor_id,request_id,fingerprint,operation,reason,before_attended_at,after_attended_at,revision)
    values(target,subject,auth.uid(),request_id,sig,operation,explanation,old_time,new_time,version+1);
  return jsonb_build_object('attended_at',new_time,'revision',version+1);
end;
$$;
revoke all on function private.change_attendance(uuid,uuid,uuid,integer,text,text,timestamptz) from public,anon;
grant execute on function private.change_attendance(uuid,uuid,uuid,integer,text,text,timestamptz) to authenticated;
create function public.change_attendance(request_id uuid,target uuid,subject uuid,expected_revision integer,operation text,reason text default '',corrected_at timestamptz default null)
returns jsonb language sql security invoker set search_path='' as $$ select private.change_attendance(request_id,target,subject,expected_revision,operation,reason,corrected_at); $$;
revoke all on function public.change_attendance(uuid,uuid,uuid,integer,text,text,timestamptz) from public,anon;
grant execute on function public.change_attendance(uuid,uuid,uuid,integer,text,text,timestamptz) to authenticated;

-- 取消済みでも版番号を返す。本人の状態と、担当者の訂正対象だけを返す。
create function private.attendance_states(target uuid,manage boolean,keyword text,page_number integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare a public.activities; result jsonb;
begin
  select * into a from public.activities where id=target;
  if not found or auth.uid() is null or not private.is_active_member() or manage is null
    or (manage and not private.can_manage_activity(a.department_id))
    or (not manage and not private.can_view_activity(a.department_id)) then raise exception 'Attendance access denied' using errcode='42501'; end if;
  if page_number is null or page_number not between 1 and 10000 or keyword is null or char_length(keyword)>100 then raise exception 'Invalid page' using errcode='22023'; end if;
  with candidates as (
    select m.id as member_id,m.display_name,t.attended_at,
      coalesce((select max(h.revision) from public.attendance_audit h where h.activity_id=target and h.member_id=m.id),0) as revision
    from public.members m left join public.activity_attendance t on t.member_id=m.id and t.activity_id=target
    where (case when manage then (private.attendance_eligible(target,m.id) or t.member_id is not null) else m.id=auth.uid() end)
      and (not manage or strpos(lower(m.display_name),lower(btrim(keyword)))>0)
  ), paged as (select * from candidates order by display_name,member_id limit 20 offset (page_number-1)*20)
  select jsonb_build_object('total',(select count(*) from candidates),'items',coalesce((select jsonb_agg(to_jsonb(p) order by display_name,member_id) from paged p),'[]'::jsonb)) into result;
  return result;
end;
$$;
revoke all on function private.attendance_states(uuid,boolean,text,integer) from public,anon;
grant execute on function private.attendance_states(uuid,boolean,text,integer) to authenticated;
create function public.attendance_states(target uuid,manage boolean default false,keyword text default '',page_number integer default 1)
returns jsonb language sql security invoker set search_path='' as $$ select private.attendance_states(target,manage,keyword,page_number); $$;
revoke all on function public.attendance_states(uuid,boolean,text,integer) from public,anon;
grant execute on function public.attendance_states(uuid,boolean,text,integer) to authenticated;
comment on table public.attendance_audit is '出席・本人取消・運用訂正の履歴。訂正前の出席時刻を保持。導入前の履歴は遡及作成しない。';

create function public.my_attendance_states(targets uuid[])
returns table(activity_id uuid,attended_at timestamptz,revision integer)
language sql stable security invoker set search_path='' as $$
  select a.id,t.attended_at,coalesce((select max(h.revision) from public.attendance_audit h where h.activity_id=a.id and h.member_id=auth.uid()),0)
  from public.activities a left join public.activity_attendance t on t.activity_id=a.id and t.member_id=auth.uid()
  where a.id=any(targets) and cardinality(targets)<=100;
$$;
revoke all on function public.my_attendance_states(uuid[]) from public,anon;
grant execute on function public.my_attendance_states(uuid[]) to authenticated;
