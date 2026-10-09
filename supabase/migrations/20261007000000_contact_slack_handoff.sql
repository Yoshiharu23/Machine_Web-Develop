-- メール認証・サイト内会話とは別の受付。旧データは変更しない。
create table public.slack_contact_requests (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  fingerprint text not null,
  claim_digest text not null unique check(claim_digest ~ '^[0-9a-f]{64}$'),
  nickname text not null check(char_length(nickname)<=80),
  body text not null check(char_length(body) between 1 and 3000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '24 hours',
  slack_user_id text,
  state text not null default 'waiting' check(state in ('waiting','queued','ready','failed','closing','closed')),
  channel_id text unique,
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  lease_token uuid,
  lease_until timestamptz,
  closed_by text,
  closed_at timestamptz,
  last_error text check(last_error in ('delivery_failed','needs_review'))
);
create index slack_contact_due on public.slack_contact_requests(next_attempt_at) where state in ('queued','closing','failed');
create index slack_contact_created on public.slack_contact_requests(created_at);
alter table public.slack_contact_requests enable row level security;
revoke all on public.slack_contact_requests from public,anon,authenticated;
grant all on public.slack_contact_requests to service_role;

create function public.submit_slack_contact(nonce uuid,claim_hash text,display_name text,message_body text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.slack_contact_requests; fp text;
begin
  if nonce is null or claim_hash is null or claim_hash !~ '^[0-9a-f]{64}$' or display_name is null or char_length(display_name)>80
    or message_body is null or char_length(message_body) not between 1 and 3000 or message_body !~ '[^[:space:]]' then
    return jsonb_build_object('error','invalid');
  end if;
  -- 未認証受付の総量をDBで制限。同一送信の再試行は枠を消費しない。
  perform pg_advisory_xact_lock(70100701);
  fp:=encode(sha256(convert_to(jsonb_build_array(display_name,message_body)::text,'UTF8')),'hex');
  select * into r from public.slack_contact_requests where request_id=nonce;
  if found then
    if r.fingerprint<>fp or r.claim_digest<>claim_hash then return jsonb_build_object('error','conflict'); end if;
    if r.expires_at<=now() then return jsonb_build_object('error','expired'); end if;
    return jsonb_build_object('id',r.id);
  end if;
  if (select count(*) from public.slack_contact_requests where created_at>now()-interval '10 minutes')>=20 then
    return jsonb_build_object('error','rate_limited');
  end if;
  insert into public.slack_contact_requests(request_id,fingerprint,claim_digest,nickname,body)
    values(nonce,fp,claim_hash,display_name,message_body) returning * into r;
  return jsonb_build_object('id',r.id);
end;
$$;
create function public.claim_slack_contact(claim_hash text,slack_user text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.slack_contact_requests;
begin
  if slack_user is null or slack_user !~ '^U[A-Z0-9]{8,}$' or claim_hash is null or claim_hash !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error','invalid'); end if;
  perform pg_advisory_xact_lock(hashtextextended('slack-contact-user:'||slack_user,0));
  select * into r from public.slack_contact_requests where claim_digest=claim_hash for update;
  if not found or r.expires_at<=now() then return jsonb_build_object('error','expired'); end if;
  if r.slack_user_id is not null and r.slack_user_id<>slack_user then return jsonb_build_object('error','claimed'); end if;
  if r.state in ('closing','closed') then return jsonb_build_object('error','closed'); end if;
  if r.slack_user_id is null then
    if exists(select 1 from public.slack_contact_requests where slack_user_id=slack_user and state<>'closed') then
      return jsonb_build_object('error','active_request');
    end if;
    update public.slack_contact_requests set slack_user_id=slack_user,state='queued' where id=r.id;
    r.state:='queued';
  end if;
  return jsonb_build_object('state',r.state,'channel_id',case when r.state='ready' then r.channel_id else null end);
end;
$$;
create function public.lease_slack_contact() returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.slack_contact_requests;
begin
  select * into r from public.slack_contact_requests where state in ('queued','closing','failed') and attempts<5 and slack_user_id is not null
    and next_attempt_at<=now() and (lease_until is null or lease_until<=now()) order by next_attempt_at,id for update skip locked limit 1;
  if not found then return null; end if;
  update public.slack_contact_requests set attempts=attempts+1,lease_token=gen_random_uuid(),lease_until=now()+interval '2 minutes'
    where id=r.id returning * into r;
  return to_jsonb(r)-'claim_digest'-'fingerprint'-'request_id';
end;
$$;
create function public.finish_slack_contact(target uuid,lease uuid,channel text,success boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare r public.slack_contact_requests;
begin
  select * into r from public.slack_contact_requests where id=target and lease_token=lease and lease_until>now() for update;
  if not found or success is null or (channel is not null and channel !~ '^[CG][A-Z0-9]{8,}$') then return false; end if;
  if success and channel is null then return false; end if;
  if r.channel_id is not null and channel is distinct from r.channel_id then return false; end if;
  update public.slack_contact_requests set channel_id=coalesce(r.channel_id,channel),
    state=case when success then case when r.state='closing' then 'closed' else 'ready' end else case when r.state='closing' then 'closing' else 'failed' end end,
    closed_at=case when success and r.state='closing' then now() else closed_at end,
    last_error=case when success then null else 'delivery_failed' end,
    next_attempt_at=now()+interval '1 minute'*power(2,least(r.attempts-1,4)),lease_token=null,lease_until=null where id=target;
  return true;
end;
$$;
revoke all on function public.submit_slack_contact(uuid,text,text,text),public.claim_slack_contact(text,text),public.lease_slack_contact(),public.finish_slack_contact(uuid,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.submit_slack_contact(uuid,text,text,text),public.claim_slack_contact(text,text),public.lease_slack_contact(),public.finish_slack_contact(uuid,uuid,text,boolean) to service_role;
create function public.checkpoint_slack_contact(target uuid,lease uuid,channel text) returns boolean
language plpgsql security definer set search_path='' as $$
declare affected integer;
begin
  if channel is not null and channel !~ '^[CG][A-Z0-9]{8,}$' then return false; end if;
  update public.slack_contact_requests set channel_id=coalesce(channel_id,channel)
    where id=target and lease_token=lease and lease_until>now() and (channel_id is null or channel_id=channel);
  get diagnostics affected=row_count; return affected=1;
end;
$$;
revoke all on function public.checkpoint_slack_contact(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.checkpoint_slack_contact(uuid,uuid,text) to service_role;
create function public.close_slack_contact(channel text,actor text) returns boolean
language plpgsql security definer set search_path='' as $$
declare r public.slack_contact_requests;
begin
  if actor is null or actor !~ '^U[A-Z0-9]{8,}$' then return false; end if;
  select * into r from public.slack_contact_requests where channel_id=channel for update;
  if not found or r.slack_user_id=actor then return false; end if;
  if r.state in ('closing','closed') then return true; end if;
  if r.state<>'ready' then return false; end if;
  update public.slack_contact_requests set state='closing',attempts=0,next_attempt_at=now(),closed_by=actor where id=r.id;
  return true;
end;
$$;
revoke all on function public.close_slack_contact(text,text) from public,anon,authenticated;
grant execute on function public.close_slack_contact(text,text) to service_role;
