-- B12: activitiesを正本とし、既存活動は会員限定のまま移行する。
alter table public.activities
  add column visibility text not null default 'members' check (visibility in ('members', 'public')),
  add column revision integer not null default 1 check (revision > 0);
alter table public.activities add constraint activities_finite_dates check (isfinite(starts_at) and isfinite(ends_at));
create index activities_public_start_idx on public.activities(starts_at, id) where visibility = 'public';

create table public.activity_audit (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  actor_id uuid not null references public.members(id),
  request_id uuid not null,
  fingerprint text not null,
  action text not null check (action in ('create', 'update', 'cancel', 'restore')),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  before_state jsonb,
  after_state jsonb not null,
  occurred_at timestamptz not null default clock_timestamp(),
  unique(actor_id, request_id)
);
create index activity_audit_activity_idx on public.activity_audit(activity_id, occurred_at desc);
alter table public.activity_audit enable row level security;
revoke all on public.activity_audit from public, anon, authenticated;
grant all on public.activity_audit to service_role;
grant select on public.activity_audit to authenticated;
create policy activity_audit_managers on public.activity_audit for select to authenticated using (
  exists(select 1 from public.activities a where a.id = activity_id and private.can_manage_activity(a.department_id))
);
-- 版確認・監査を迂回する直接書き込みを禁止する。既存の読み取りRLSは維持。
revoke insert(title,description,location,department_id,starts_at,ends_at,cancelled),
  update(title,description,location,starts_at,ends_at,cancelled) on public.activities from authenticated;

create function private.save_activity(request_id uuid, target uuid, expected_revision integer, payload jsonb, reason text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  previous public.activities;
  saved public.activities;
  replay public.activity_audit;
  department text;
  signature text;
  operation text;
begin
  if auth.uid() is null or not private.is_active_member() then
    raise exception 'Activity access denied' using errcode = '42501';
  end if;
  if request_id is null or target is null or expected_revision is null or expected_revision < 0
    or reason is null or char_length(btrim(reason)) not between 1 and 500
    or payload is null or jsonb_typeof(payload) <> 'object' then
    raise exception 'Invalid activity' using errcode = '22023';
  end if;
  if not (payload ?& array['title','description','location','department_id','starts_at','ends_at','cancelled','visibility'])
    or exists(select 1 from jsonb_object_keys(payload) k where k not in ('title','description','location','department_id','starts_at','ends_at','cancelled','visibility'))
    or exists(select 1 from unnest(array['title','description','location','starts_at','ends_at','visibility']) k where jsonb_typeof(payload->k) <> 'string')
    or jsonb_typeof(payload->'department_id') not in ('string','null')
    or jsonb_typeof(payload->'cancelled') <> 'boolean'
    or payload->>'visibility' not in ('members','public') then
    raise exception 'Invalid activity payload' using errcode = '22023';
  end if;
  department := payload->>'department_id';
  -- 同一送信の再試行と、異なる送信による同一活動の更新を直列化。
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || request_id::text, 12));
  perform pg_advisory_xact_lock(hashtextextended(target::text, 13));
  select * into previous from public.activities a where a.id = target for update;
  if not private.can_manage_activity(case when previous.id is null then department else previous.department_id end) then
    raise exception 'Activity access denied' using errcode = '42501';
  end if;
  signature := md5(jsonb_build_object('target',target,'revision',expected_revision,'payload',payload,'reason',reason)::text);
  select * into replay from public.activity_audit a where a.actor_id = auth.uid() and a.request_id = save_activity.request_id;
  if found then
    if replay.fingerprint <> signature then raise exception 'Request reused with different input' using errcode = '22023'; end if;
    return replay.activity_id;
  end if;
  if (previous.id is null and expected_revision <> 0)
    or (previous.id is not null and previous.revision <> expected_revision) then
    raise exception 'Activity revision conflict' using errcode = '40001';
  end if;
  if previous.id is not null and previous.department_id is distinct from department then
    raise exception 'Activity department is immutable' using errcode = '22023';
  end if;
  if previous.id is null then
    insert into public.activities(id,title,description,location,department_id,starts_at,ends_at,cancelled,visibility,created_by)
    values(target,btrim(payload->>'title'),payload->>'description',btrim(payload->>'location'),department,
      (payload->>'starts_at')::timestamptz,(payload->>'ends_at')::timestamptz,(payload->>'cancelled')::boolean,payload->>'visibility',auth.uid()) returning * into saved;
    operation := 'create';
  else
    update public.activities set title=btrim(payload->>'title'), description=payload->>'description', location=btrim(payload->>'location'),
      starts_at=(payload->>'starts_at')::timestamptz, ends_at=(payload->>'ends_at')::timestamptz,
      cancelled=(payload->>'cancelled')::boolean, visibility=payload->>'visibility', revision=revision+1
      where id=target returning * into saved;
    operation := case when not previous.cancelled and saved.cancelled then 'cancel'
      when previous.cancelled and not saved.cancelled then 'restore' else 'update' end;
  end if;
  insert into public.activity_audit(activity_id,actor_id,request_id,fingerprint,action,reason,before_state,after_state)
    values(target,auth.uid(),request_id,signature,operation,btrim(reason),
      case when previous.id is null then null else to_jsonb(previous) end,to_jsonb(saved));
  return target;
end;
$$;
revoke all on function private.save_activity(uuid,uuid,integer,jsonb,text) from public, anon;
grant execute on function private.save_activity(uuid,uuid,integer,jsonb,text) to authenticated;
create function public.save_activity(request_id uuid, target uuid, expected_revision integer, payload jsonb, reason text)
returns uuid language sql security invoker set search_path = '' as $$
  select private.save_activity(request_id,target,expected_revision,payload,reason);
$$;
revoke all on function public.save_activity(uuid,uuid,integer,jsonb,text) from public, anon;
grant execute on function public.save_activity(uuid,uuid,integer,jsonb,text) to authenticated;

-- 公開投影だけを返す。内部案内・作成者・出席者・監査は一切含めない。
create function private.public_activity_schedule(past boolean, page_number integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if past is null or page_number is null or page_number not between 1 and 10000 then
    raise exception 'Invalid schedule page' using errcode = '22023';
  end if;
  with visible as (
    select id,title,location,department_id,starts_at,ends_at,cancelled from public.activities
    where visibility='public' and (case when past then ends_at <= now() else ends_at > now() end)
  ), paged as (
    select * from visible order by case when not past then starts_at end asc, case when past then starts_at end desc, id
    limit 20 offset (page_number-1)*20
  ) select jsonb_build_object('total',(select count(*) from visible),'items',coalesce((select jsonb_agg(to_jsonb(p) order by case when not past then p.starts_at end asc, case when past then p.starts_at end desc,p.id) from paged p),'[]'::jsonb)) into result;
  return result;
end;
$$;
revoke all on function private.public_activity_schedule(boolean,integer) from public;
grant usage on schema private to anon;
grant execute on function private.public_activity_schedule(boolean,integer) to anon, authenticated;
create function public.public_activity_schedule(past boolean default false, page_number integer default 1)
returns jsonb language sql stable security invoker set search_path = '' as $$ select private.public_activity_schedule(past,page_number); $$;
revoke all on function public.public_activity_schedule(boolean,integer) from public;
grant execute on function public.public_activity_schedule(boolean,integer) to anon, authenticated;
comment on table public.activity_audit is 'B12: 活動の登録・変更・中止・再開。一般会員からは閲覧・改ざん不可。';
