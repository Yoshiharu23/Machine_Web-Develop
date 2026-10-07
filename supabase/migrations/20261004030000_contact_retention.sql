-- ローカル検証用の保持期限処理。本番の定期実行は #28 の運用確認後。
create function public.cleanup_contact_data(dry_run boolean default true, target_emails text[] default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  thread_ids uuid[]; session_ids text[]; challenge_emails text[]; identity_ids uuid[];
begin
  if dry_run is null then raise exception 'dry_run required' using errcode = '22023'; end if;
  -- 同時の再開・本人確認・配送取得と競合したら待たずに失敗し、後で再実行する。
  lock table public.contact_challenges, public.contact_sessions, public.contact_identities,
    public.contact_threads, public.contact_messages, public.contact_events,
    public.contact_receipts, public.contact_staff_commands, public.contact_notification_retries
    in share row exclusive mode nowait;
  select coalesce(array_agg(id), '{}'::uuid[]) into thread_ids from (
    select t.id from public.contact_threads t join public.contact_identities i on i.id = t.identity_id
    where t.status = 'completed' and t.completed_at <= now() - interval '180 days'
      and (target_emails is null or i.email = any(target_emails))
      and not exists(select 1 from public.contact_events e where e.thread_id = t.id and e.lease_until > now())
    order by t.completed_at, t.id limit 500
  ) eligible;
  select coalesce(array_agg(digest), '{}'::text[]) into session_ids from (
    select s.digest from public.contact_sessions s join public.contact_identities i on i.id = s.identity_id
    where s.expires_at <= now() and (target_emails is null or i.email = any(target_emails))
    order by s.expires_at, s.digest limit 500
  ) eligible;
  -- 10分のコード期限だけで消すと1時間の累積制限を回避できるため、全期限を確認する。
  select coalesce(array_agg(email), '{}'::text[]) into challenge_emails from (
    select c.email from public.contact_challenges c where c.expires_at <= now()
      and c.window_start <= now() - interval '1 hour' and c.last_sent_at <= now() - interval '60 seconds'
      and (target_emails is null or c.email = any(target_emails))
    order by c.expires_at, c.email limit 500
  ) eligible;
  select coalesce(array_agg(id), '{}'::uuid[]) into identity_ids from (
    select i.id from public.contact_identities i where i.verified_at <= now() - interval '24 hours'
      and (target_emails is null or i.email = any(target_emails))
      and not exists(select 1 from public.contact_threads t where t.identity_id = i.id and not (t.id = any(thread_ids)))
      and not exists(select 1 from public.contact_sessions s where s.identity_id = i.id and not (s.digest = any(session_ids)))
      and not exists(select 1 from public.contact_challenges c where c.email = i.email and not (c.email = any(challenge_emails)))
    order by i.verified_at, i.id limit 500
  ) eligible;
  if not dry_run then
    delete from public.contact_threads where id = any(thread_ids);
    delete from public.contact_sessions where digest = any(session_ids);
    delete from public.contact_challenges where email = any(challenge_emails);
    delete from public.contact_identities where id = any(identity_ids);
  end if;
  return jsonb_build_object('dry_run', dry_run, 'threads', cardinality(thread_ids),
    'sessions', cardinality(session_ids), 'challenges', cardinality(challenge_emails), 'identities', cardinality(identity_ids));
end;
$$;
revoke all on function public.cleanup_contact_data(boolean,text[]) from public, anon, authenticated;
grant execute on function public.cleanup_contact_data(boolean,text[]) to service_role;
