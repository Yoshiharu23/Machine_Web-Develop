-- B05-01-01: 受付基盤。本人確認と公開APIの接続は#60で行う。
-- 問い合わせの本人は会員Authとは独立。書き込みは信頼済みサーバーだけ。
create table public.contact_identities (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email)) and char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  verified_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table public.contact_staff (
  member_id uuid primary key references public.members(id) on delete cascade
);
create table public.contact_threads (
  id uuid primary key default gen_random_uuid(),
  identity_id uuid not null references public.contact_identities(id),
  request_id uuid not null,
  request_fingerprint bytea not null,
  category text not null check (category in ('membership','account','problem','activities','other')),
  nickname text not null default '' check (char_length(nickname) <= 80),
  status text not null default 'unhandled' check (status in ('unhandled','in_progress','completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(identity_id, request_id),
  check ((status = 'completed') = (completed_at is not null))
);
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.contact_threads(id) on delete cascade,
  sender text not null check (sender in ('requester','staff')),
  body text not null check (char_length(body) between 1 and 3000 and body ~ '[^[:space:]]'),
  created_at timestamptz not null default now()
);
create index contact_messages_thread_idx on public.contact_messages(thread_id, created_at);
create index contact_threads_identity_idx on public.contact_threads(identity_id, created_at);
-- 本文・メールはイベントに複製しない。配送処理・再送は#46/#61で実装する。
create table public.contact_events (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.contact_threads(id) on delete cascade,
  kind text not null check (kind in ('intake','requester_reply','staff_reply')),
  message_id uuid not null unique references public.contact_messages(id) on delete cascade,
  state text not null default 'pending' check (state in ('pending','sent','failed')),
  created_at timestamptz not null default now()
);

alter table public.contact_identities enable row level security;
alter table public.contact_staff enable row level security;
alter table public.contact_threads enable row level security;
alter table public.contact_messages enable row level security;
alter table public.contact_events enable row level security;
revoke all on public.contact_identities, public.contact_staff, public.contact_threads, public.contact_messages, public.contact_events from public, anon, authenticated;
grant all on public.contact_identities, public.contact_staff, public.contact_threads, public.contact_messages, public.contact_events to service_role;
grant select on public.contact_threads, public.contact_messages to authenticated;

create function private.is_contact_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_active_member() and exists (
    select 1 from public.contact_staff where member_id = (select auth.uid()));
$$;
revoke all on function private.is_contact_staff() from public, anon;
grant execute on function private.is_contact_staff() to authenticated;
create policy contact_staff_read_threads on public.contact_threads for select to authenticated
  using ((select private.is_contact_staff()));
create policy contact_staff_read_messages on public.contact_messages for select to authenticated
  using ((select private.is_contact_staff()));

-- 呼び出し元が本人確認済みidentityを決定する。ブラウザー入力のIDを渡さない。
-- 本人単位のロックで同時送信とレート制限を直列化する。
create function public.create_contact_intake(
  verified_identity uuid, submission_id uuid, selected_category text, display_nickname text, message_body text
) returns uuid language plpgsql security definer set search_path = '' as $$
declare identity_row public.contact_identities; existing public.contact_threads; thread_id uuid; message_id uuid;
begin
  select * into identity_row from public.contact_identities where id = verified_identity for update;
  if not found or identity_row.verified_at > now() or identity_row.verified_at <= now() - interval '10 minutes' then
    raise exception 'Verification required' using errcode = '42501';
  end if;
  if submission_id is null or selected_category is null or selected_category not in ('membership','account','problem','activities','other')
    or display_nickname is null or char_length(display_nickname) > 80
    or message_body is null or char_length(message_body) not between 1 and 3000 or message_body !~ '[^[:space:]]' then
    raise exception 'Invalid contact input' using errcode = '22023';
  end if;
  select * into existing from public.contact_threads t where t.identity_id = verified_identity and t.request_id = submission_id;
  if found then
    if existing.category <> selected_category or existing.nickname <> display_nickname or existing.request_fingerprint <> sha256(convert_to(jsonb_build_array(selected_category, display_nickname, message_body)::text, 'UTF8')) then raise exception 'Submission conflict' using errcode = '22023'; end if;
    return existing.id;
  end if;
  if exists (select 1 from public.contact_threads t where t.identity_id = verified_identity and t.created_at > now() - interval '60 seconds') then
    raise exception 'Contact rate limited' using errcode = 'P0001';
  end if;
  insert into public.contact_threads(identity_id, request_id, category, nickname, request_fingerprint)
    values(verified_identity, submission_id, selected_category, display_nickname, sha256(convert_to(jsonb_build_array(selected_category, display_nickname, message_body)::text, 'UTF8'))) returning id into thread_id;
  insert into public.contact_messages(thread_id, sender, body)
    values(thread_id, 'requester', message_body) returning id into message_id;
  insert into public.contact_events(thread_id, kind, message_id) values(thread_id, 'intake', message_id);
  return thread_id;
end;
$$;
revoke all on function public.create_contact_intake(uuid,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.create_contact_intake(uuid,uuid,text,text,text) to service_role;
