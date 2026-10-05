-- 利用者単位で全案件の投稿を直列化。保存済みの再送は既存処理で照合する。
alter function public.create_contact_intake(uuid,uuid,text,text,text) set schema private;
alter function private.create_contact_intake(uuid,uuid,text,text,text) rename to contact_intake_core;
revoke all on function private.contact_intake_core(uuid,uuid,text,text,text) from public,anon,authenticated,service_role;
create function public.create_contact_intake(verified_identity uuid,submission_id uuid,selected_category text,display_nickname text,message_body text)
returns uuid language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.contact_identities where id=verified_identity for update;
  if not exists(select 1 from public.contact_threads where identity_id=verified_identity and request_id=submission_id)
    and (select count(*) from public.contact_messages m join public.contact_threads t on t.id=m.thread_id
      where t.identity_id=verified_identity and m.sender='requester' and m.created_at>now()-interval '1 hour')>=50 then
    raise exception 'Contact rate limited' using errcode='P0001';
  end if;
  return private.contact_intake_core(verified_identity,submission_id,selected_category,display_nickname,message_body);
end;
$$;
revoke all on function public.create_contact_intake(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.create_contact_intake(uuid,uuid,text,text,text) to service_role;

alter function public.contact_session_action(text,text,jsonb) set schema private;
alter function private.contact_session_action(text,text,jsonb) rename to contact_session_receipts;
revoke all on function private.contact_session_receipts(text,text,jsonb) from public,anon,authenticated,service_role;
create function public.contact_session_action(session_digest text,operation text,payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare owner_id uuid;
begin
  if operation='reply' then
    select identity_id into owner_id from public.contact_sessions where digest=session_digest and expires_at>now();
    if not found then return jsonb_build_object('error','unauthorized'); end if;
    perform 1 from public.contact_identities where id=owner_id for update;
    if not exists(select 1 from public.contact_threads where id=(payload->>'id')::uuid and identity_id=owner_id) then
      return jsonb_build_object('error','not_found');
    end if;
    if not exists(select 1 from public.contact_messages where thread_id=(payload->>'id')::uuid and request_id=(payload->>'request_id')::uuid)
      and (select count(*) from public.contact_messages m join public.contact_threads t on t.id=m.thread_id
        where t.identity_id=owner_id and m.sender='requester' and m.created_at>now()-interval '1 hour')>=50 then
      return jsonb_build_object('error','rate_limited');
    end if;
  end if;
  return private.contact_session_receipts(session_digest,operation,payload);
end;
$$;
revoke all on function public.contact_session_action(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.contact_session_action(text,text,jsonb) to service_role;
