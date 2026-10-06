-- #45: 担当者の返信・状態更新。Supabase会員認証と明示許可の両方を要求。
alter table public.contact_threads add column revision integer not null default 0;
alter table public.contact_messages add column actor_id uuid references public.members(id);
create table public.contact_staff_commands (
  actor_id uuid not null references public.members(id), request_id uuid not null,
  thread_id uuid not null references public.contact_threads(id) on delete cascade,
  operation text not null, before_state jsonb not null,
  fingerprint bytea not null, result jsonb not null, occurred_at timestamptz not null default now(),
  primary key(actor_id,request_id)
);
alter table public.contact_staff_commands enable row level security;
revoke all on public.contact_staff_commands from public,anon,authenticated;
grant all on public.contact_staff_commands to service_role;
create function private.contact_bump_revision() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.contact_threads set revision = revision + 1 where id = new.thread_id;
  return new;
end;
$$;
revoke all on function private.contact_bump_revision() from public,anon,authenticated;
create trigger contact_message_revision after insert on public.contact_messages for each row execute function private.contact_bump_revision();

create function public.contact_staff_action(operation text, payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.contact_threads; result jsonb; mid uuid; rid uuid; fingerprint bytea; previous public.contact_staff_commands; next_status text; body_text text;
begin
  if not private.is_contact_staff() then raise exception 'Contact access denied' using errcode='42501'; end if;
  if operation = 'list' then
    select coalesce(jsonb_agg(to_jsonb(q)), '[]') into result from (
      select id,category,status,created_at,nickname,revision from public.contact_threads order by created_at desc,id limit 100
    ) q;
    return jsonb_build_object('threads',result);
  end if;
  if operation not in ('read','reply','status') then return jsonb_build_object('error','invalid'); end if;
  select * into t from public.contact_threads where id = (payload->>'id')::uuid for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if operation = 'read' then
    select coalesce(jsonb_agg(to_jsonb(q)), '[]') into result from (
      select id,sender,body,created_at from public.contact_messages where thread_id=t.id order by created_at,id
    ) q;
    return jsonb_build_object('thread',jsonb_build_object('id',t.id,'category',t.category,'status',t.status,'revision',t.revision,'nickname',t.nickname), 'messages',result);
  end if;
  rid := (payload->>'request_id')::uuid;
  if rid is null or payload->>'revision' is null then return jsonb_build_object('error','invalid'); end if;
  fingerprint := sha256(convert_to(jsonb_build_array(operation,payload)::text,'UTF8'));
  -- 同じ担当者の同じコマンドIDを直列化（別案件への誤再利用も拒否）。
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || rid::text,0));
  select * into previous from public.contact_staff_commands where actor_id=auth.uid() and request_id=rid;
  if found then
    if previous.fingerprint <> fingerprint then return jsonb_build_object('error','conflict'); end if;
    return previous.result;
  end if;
  if t.revision <> (payload->>'revision')::integer then return jsonb_build_object('error','conflict'); end if;
  if operation='reply' then
    body_text := payload->>'body';
    if body_text is null or char_length(body_text) not between 1 and 3000 or body_text !~ '[^[:space:]]' then return jsonb_build_object('error','invalid'); end if;
    if t.status='completed' then return jsonb_build_object('error','closed'); end if;
    insert into public.contact_messages(thread_id,sender,body,request_id,actor_id) values(t.id,'staff',body_text,rid,auth.uid()) returning id into mid;
    insert into public.contact_events(thread_id,kind,message_id) values(t.id,'staff_reply',mid);
    update public.contact_threads set status='in_progress' where id=t.id;
  else
    next_status:=payload->>'status';
    if next_status is null or next_status not in ('unhandled','in_progress','completed') then return jsonb_build_object('error','invalid'); end if;
    if t.status='completed' and t.completed_at < now()-interval '30 days' and next_status <> 'completed' then return jsonb_build_object('error','closed'); end if;
    update public.contact_threads set status=next_status,revision=revision+1,
      completed_at=case when next_status='completed' then coalesce(completed_at,now()) else null end where id=t.id;
  end if;
  select jsonb_build_object('id',id,'revision',revision,'status',status) into result from public.contact_threads where id=t.id;
  insert into public.contact_staff_commands(actor_id,request_id,thread_id,operation,before_state,fingerprint,result) values(auth.uid(),rid,t.id,operation,jsonb_build_object('revision',t.revision,'status',t.status),fingerprint,result);
  return result;
end;
$$;
revoke all on function public.contact_staff_action(text,jsonb) from public,anon;
grant execute on function public.contact_staff_action(text,jsonb) to authenticated;
