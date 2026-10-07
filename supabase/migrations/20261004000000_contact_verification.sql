-- #60: コード/セッションはダイジェストのみ。公開クライアントに認証表を公開しない。
create table public.contact_challenges (
  email text primary key,
  challenge_id uuid not null unique,
  code_digest text,
  expires_at timestamptz not null,
  last_sent_at timestamptz not null,
  attempts integer not null default 0,
  window_start timestamptz not null default now(),
  sends integer not null default 1,
  failures integer not null default 0
);
create table public.contact_auth_budget (
  id boolean primary key default true check(id),
  window_start timestamptz not null default now(),
  sends integer not null default 0
);
insert into public.contact_auth_budget(id) values(true);
create table public.contact_sessions (
  digest text primary key,
  identity_id uuid not null references public.contact_identities(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '24 hours'
);
alter table public.contact_challenges enable row level security;
alter table public.contact_auth_budget enable row level security;
alter table public.contact_sessions enable row level security;
revoke all on public.contact_challenges, public.contact_auth_budget, public.contact_sessions from public, anon, authenticated;
grant all on public.contact_challenges, public.contact_auth_budget, public.contact_sessions to service_role;

create function public.request_contact_code(target_email text, new_challenge uuid, new_digest text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare c public.contact_challenges; b public.contact_auth_budget;
begin
  if target_email is null or char_length(target_email) > 254 or target_email <> lower(btrim(target_email))
    or target_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    or new_challenge is null or new_digest is null or new_digest !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid verification request' using errcode = '22023';
  end if;
  -- グローバル上限はローカル検証用の初期値。メール個別上限も併用する。
  select * into b from public.contact_auth_budget where id = true for update;
  if b.window_start <= now() - interval '1 hour' then
    update public.contact_auth_budget set window_start = now(), sends = 0 where id = true;
    b.sends := 0;
  end if;
  if b.sends >= 60 then return false; end if;
  select * into c from public.contact_challenges where email = target_email for update;
  if found then
    if c.last_sent_at > now() - interval '60 seconds' then return false; end if;
    if c.window_start <= now() - interval '1 hour' then
      c.window_start := now(); c.sends := 0; c.failures := 0;
    end if;
    if c.sends >= 5 or c.failures >= 20 then return false; end if;
    update public.contact_challenges set challenge_id = new_challenge, code_digest = new_digest,
      expires_at = now() + interval '10 minutes', last_sent_at = now(), attempts = 0,
      window_start = c.window_start, sends = c.sends + 1, failures = c.failures where email = target_email;
  else
    insert into public.contact_challenges(email, challenge_id, code_digest, expires_at, last_sent_at)
      values(target_email, new_challenge, new_digest, now() + interval '10 minutes', now());
  end if;
  update public.contact_auth_budget set sends = sends + 1 where id = true;
  return true;
end;
$$;
create function public.verify_contact_code(challenge uuid, supplied_digest text, session_digest text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare c public.contact_challenges; owner_id uuid;
begin
  if session_digest is null or session_digest !~ '^[0-9a-f]{64}$' then return false; end if;
  select * into c from public.contact_challenges where challenge_id = challenge for update;
  if not found or c.code_digest is null or c.expires_at <= now() or c.attempts >= 5 or c.failures >= 20 then return false; end if;
  if supplied_digest is distinct from c.code_digest then
    update public.contact_challenges set attempts = attempts + 1, failures = failures + 1,
      code_digest = case when attempts + 1 >= 5 then null else code_digest end where email = c.email;
    -- 例外ではなくfalseを返し、失敗回数の更新をコミットする。
    return false;
  end if;
  update public.contact_challenges set code_digest = null where email = c.email;
  insert into public.contact_identities(email, verified_at) values(c.email, now())
    on conflict(email) do update set verified_at = now() returning id into owner_id;
  insert into public.contact_sessions(digest, identity_id) values(session_digest, owner_id);
  return true;
end;
$$;
-- 追記の再試行を区別するID。初回の送信IDとは別に案件内で一意にする。
alter table public.contact_messages add column request_id uuid;
create unique index contact_message_request_idx on public.contact_messages(thread_id, request_id) where request_id is not null;

create function public.contact_session_action(session_digest text, operation text, payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare owner_id uuid; t public.contact_threads; msg public.contact_messages; result jsonb; new_id uuid; body_text text; rid uuid;
begin
  select identity_id into owner_id from public.contact_sessions where digest = session_digest and expires_at > now() for share;
  if not found then return jsonb_build_object('error','unauthorized'); end if;
  if operation = 'list' then
    select coalesce(jsonb_agg(to_jsonb(q)), '[]') into result from (
      select id, category, status, created_at, completed_at from public.contact_threads where identity_id = owner_id order by created_at desc, id limit 100
    ) q;
    return jsonb_build_object('threads',result);
  elsif operation = 'create' then
    new_id := public.create_contact_intake(owner_id, (payload->>'request_id')::uuid, payload->>'category', payload->>'nickname', payload->>'body');
    return jsonb_build_object('id',new_id);
  elsif operation not in ('read','reply') then
    return jsonb_build_object('error','invalid');
  end if;
  select * into t from public.contact_threads where id = (payload->>'id')::uuid and identity_id = owner_id for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if operation = 'read' then
    select coalesce(jsonb_agg(to_jsonb(q)), '[]') into result from (
      select id, sender, body, created_at from public.contact_messages where thread_id = t.id order by created_at, id
    ) q;
    return jsonb_build_object('thread',jsonb_build_object('id',t.id,'status',t.status,'category',t.category,'completed_at',t.completed_at),'messages',result);
  end if;
  body_text := payload->>'body'; rid := (payload->>'request_id')::uuid;
  if rid is null or body_text is null or char_length(body_text) not between 1 and 3000 or body_text !~ '[^[:space:]]' then
    return jsonb_build_object('error','invalid');
  end if;
  select * into msg from public.contact_messages where thread_id = t.id and request_id = rid;
  if found then
    if msg.sender <> 'requester' or msg.body <> body_text then return jsonb_build_object('error','conflict'); end if;
    return jsonb_build_object('id', msg.id);
  end if;
  if t.status = 'completed' and t.completed_at < now() - interval '30 days' then return jsonb_build_object('error','closed'); end if;
  if exists(select 1 from public.contact_messages where thread_id = t.id and sender = 'requester' and created_at > now() - interval '3 seconds') then
    return jsonb_build_object('error','rate_limited');
  end if;
  insert into public.contact_messages(thread_id,sender,body,request_id) values(t.id,'requester',body_text,rid) returning id into new_id;
  insert into public.contact_events(thread_id,kind,message_id) values(t.id,'requester_reply',new_id);
  if t.status = 'completed' then update public.contact_threads set status = 'unhandled', completed_at = null where id = t.id; end if;
  return jsonb_build_object('id', new_id);
end;
$$;
revoke all on function public.request_contact_code(text,uuid,text), public.verify_contact_code(uuid,text,text), public.contact_session_action(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.request_contact_code(text,uuid,text), public.verify_contact_code(uuid,text,text), public.contact_session_action(text,text,jsonb) to service_role;
