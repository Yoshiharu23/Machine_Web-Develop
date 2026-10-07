-- 件数だけを返す読み取り専用監視。送信済みはAPI受付済みであり受信箱到達を意味しない。
create function public.contact_notification_health() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'pending',count(*) filter(where state='pending'),
    'retrying',count(*) filter(where state='failed' and attempts<5),
    'exhausted',count(*) filter(where state<>'sent' and attempts>=5 and (lease_until is null or lease_until<=now())),
    'stalled',count(*) filter(where state<>'sent' and created_at<=now()-interval '15 minutes'),
    'expired_leases',count(*) filter(where state<>'sent' and lease_until<=now()),
    'accepted',count(*) filter(where state='sent')
  ) from public.contact_events;
$$;
revoke all on function public.contact_notification_health() from public,anon,authenticated;
grant execute on function public.contact_notification_health() to service_role;
