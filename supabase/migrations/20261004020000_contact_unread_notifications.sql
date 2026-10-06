-- #46/#61: 表示済みメッセージだけを既読にし、通知配送を会話保存から分離。
create table public.contact_receipts (
  message_id uuid not null references public.contact_messages(id) on delete cascade,
  reader_type text not null check(reader_type in ('requester','staff')),
  reader_id uuid not null,
  seen_at timestamptz not null default now(),
  primary key(message_id,reader_type,reader_id)
);
alter table public.contact_receipts enable row level security;
revoke all on public.contact_receipts from public,anon,authenticated;
grant all on public.contact_receipts to service_role;
create index contact_receipts_reader_idx on public.contact_receipts(reader_type,reader_id);

alter function public.contact_session_action(text,text,jsonb) set schema private;
alter function private.contact_session_action(text,text,jsonb) rename to contact_session_core;
revoke all on function private.contact_session_core(text,text,jsonb) from public,anon,authenticated,service_role;
create function public.contact_session_action(session_digest text,operation text,payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare owner_id uuid; result jsonb;
begin
  select identity_id into owner_id from public.contact_sessions where digest=session_digest and expires_at>now();
  if not found then return jsonb_build_object('error','unauthorized'); end if;
  if operation='seen' then
    if jsonb_typeof(payload->'message_ids') is distinct from 'array' or jsonb_array_length(payload->'message_ids')>500 then return jsonb_build_object('error','invalid'); end if;
    if not exists(select 1 from public.contact_threads where id=(payload->>'id')::uuid and identity_id=owner_id) then return jsonb_build_object('error','not_found'); end if;
    insert into public.contact_receipts(message_id,reader_type,reader_id)
      select m.id,'requester',owner_id from public.contact_messages m join public.contact_threads t on t.id=m.thread_id
      where t.id=(payload->>'id')::uuid and t.identity_id=owner_id and m.sender='staff'
      and m.id::text in (select jsonb_array_elements_text(payload->'message_ids')) on conflict do nothing;
    return jsonb_build_object('ok',true);
  end if;
  result:=private.contact_session_core(session_digest,operation,payload);
  if operation='list' and not (result ? 'error') then
    select jsonb_build_object('threads',coalesce(jsonb_agg(q.value || jsonb_build_object('unread',(
      select count(*) from public.contact_messages m where m.thread_id=(q.value->>'id')::uuid and m.sender='staff'
      and not exists(select 1 from public.contact_receipts r where r.message_id=m.id and r.reader_type='requester' and r.reader_id=owner_id)
    ))),'[]')) into result from jsonb_array_elements(result->'threads') q;
  end if;
  return result;
end;
$$;
revoke all on function public.contact_session_action(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.contact_session_action(text,text,jsonb) to service_role;

alter table public.contact_events add column attempts integer not null default 0;
alter table public.contact_events add column next_attempt_at timestamptz not null default now();
alter table public.contact_events add column lease_token uuid;
alter table public.contact_events add column lease_until timestamptz;
alter table public.contact_events add column last_error text check(last_error in ('delivery_failed','lease_expired'));
create index contact_events_due_idx on public.contact_events(next_attempt_at) where state<>'sent';
create table public.contact_notification_retries (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.contact_events(id) on delete cascade,
  actor_id uuid not null references public.members(id), occurred_at timestamptz not null default now()
);
alter table public.contact_notification_retries enable row level security;
revoke all on public.contact_notification_retries from public,anon,authenticated;
grant all on public.contact_notification_retries to service_role;

alter function public.contact_staff_action(text,jsonb) set schema private;
alter function private.contact_staff_action(text,jsonb) rename to contact_staff_core;
revoke all on function private.contact_staff_core(text,jsonb) from public,anon,authenticated,service_role;
create function public.contact_staff_action(operation text,payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; affected integer;
begin
  if not private.is_contact_staff() then raise exception 'Contact access denied' using errcode='42501'; end if;
  if operation='seen' then
    if jsonb_typeof(payload->'message_ids') is distinct from 'array' or jsonb_array_length(payload->'message_ids')>500 then return jsonb_build_object('error','invalid'); end if;
    insert into public.contact_receipts(message_id,reader_type,reader_id)
      select m.id,'staff',auth.uid() from public.contact_messages m where m.thread_id=(payload->>'id')::uuid and m.sender='requester'
      and m.id::text in (select jsonb_array_elements_text(payload->'message_ids')) on conflict do nothing;
    return jsonb_build_object('ok',true);
  elsif operation='retry_notification' then
    update public.contact_events set state='pending', attempts=0, next_attempt_at=now(),lease_token=null,lease_until=null,last_error=null
      where id=(payload->>'event_id')::uuid and thread_id=(payload->>'id')::uuid and state='failed' and (lease_until is null or lease_until<=now());
    get diagnostics affected=row_count;
    if affected=0 then return jsonb_build_object('error','conflict'); end if;
    insert into public.contact_notification_retries(event_id,actor_id) values((payload->>'event_id')::uuid,auth.uid());
    return jsonb_build_object('ok',true);
  end if;
  result:=private.contact_staff_core(operation,payload);
  if result ? 'error' then return result; end if;
  if operation='list' then
    select jsonb_build_object('threads',coalesce(jsonb_agg(q.value || jsonb_build_object('unread',(
      select count(*) from public.contact_messages m where m.thread_id=(q.value->>'id')::uuid and m.sender='requester'
      and not exists(select 1 from public.contact_receipts r where r.message_id=m.id and r.reader_type='staff' and r.reader_id=auth.uid())
    ))),'[]')) into result from jsonb_array_elements(result->'threads') q;
  elsif operation='read' then
    result:=result || jsonb_build_object('notifications',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'kind',e.kind,'state',e.state,'attempts',e.attempts,'last_error',e.last_error) order by e.created_at,e.id)
      from public.contact_events e where e.thread_id=(payload->>'id')::uuid),'[]'));
  end if;
  return result;
end;
$$;
revoke all on function public.contact_staff_action(text,jsonb) from public,anon;
grant execute on function public.contact_staff_action(text,jsonb) to authenticated;

create function public.claim_contact_events(batch_size integer default 10) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if batch_size is null or batch_size not between 1 and 10 then raise exception 'Invalid batch' using errcode='22023'; end if;
  update public.contact_events set state='failed',last_error='lease_expired',lease_token=null,lease_until=null
    where state<>'sent' and attempts>=5 and lease_until<=now();
  with picked as (
    select id from public.contact_events where state<>'sent' and attempts<5 and next_attempt_at<=now() and (lease_until is null or lease_until<=now())
    order by next_attempt_at,id for update skip locked limit batch_size
  ), claimed as (
    update public.contact_events e set attempts=attempts+1,lease_token=gen_random_uuid(),lease_until=now()+interval '2 minutes'
    from picked where e.id=picked.id returning e.*
  ) select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'thread_id',c.thread_id,'kind',c.kind,'lease_token',c.lease_token,
    'recipient',case when c.kind='staff_reply' then i.email else null end)),'[]') into result
    from claimed c join public.contact_threads t on t.id=c.thread_id join public.contact_identities i on i.id=t.identity_id;
  return result;
end;
$$;
create function public.finish_contact_event(event_id uuid,token uuid,delivered boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
  if delivered is null then return false; end if;
  update public.contact_events set state=case when delivered then 'sent' else 'failed' end,
    last_error=case when delivered then null else 'delivery_failed' end,
    next_attempt_at=now()+make_interval(secs=>least(3600,60*power(2,attempts-1))::integer),lease_token=null,lease_until=null
    where id=event_id and lease_token=token and lease_until>now() and state<>'sent';
  get diagnostics affected=row_count; return affected=1;
end;
$$;
revoke all on function public.claim_contact_events(integer),public.finish_contact_event(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.claim_contact_events(integer),public.finish_contact_event(uuid,uuid,boolean) to service_role;
