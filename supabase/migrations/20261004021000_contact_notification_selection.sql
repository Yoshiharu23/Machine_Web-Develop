-- ローカルの単一案件・検証データを他の通知から分けて処理できるようにする。
drop function public.claim_contact_events(integer);
create function public.claim_contact_events(batch_size integer default 10,target_events uuid[] default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  if batch_size is null or batch_size not between 1 and 10 then raise exception 'Invalid batch' using errcode='22023'; end if;
  update public.contact_events set state='failed',last_error='lease_expired',lease_token=null,lease_until=null
    where (target_events is null or id=any(target_events)) and state<>'sent' and attempts>=5 and lease_until<=now();
  with picked as (
    select id from public.contact_events where (target_events is null or id=any(target_events)) and state<>'sent' and attempts<5 and next_attempt_at<=now() and (lease_until is null or lease_until<=now())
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
revoke all on function public.claim_contact_events(integer,uuid[]) from public,anon,authenticated;
grant execute on function public.claim_contact_events(integer,uuid[]) to service_role;
