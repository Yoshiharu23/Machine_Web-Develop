-- #45: 案件の担当割当。閲覧権限はcontact_staffで独立して管理する。
alter table public.contact_threads add column assigned_to uuid references public.members(id) on delete set null;
create index contact_threads_assigned_idx on public.contact_threads(assigned_to);
alter function public.contact_staff_action(text,jsonb) set schema private;
alter function private.contact_staff_action(text,jsonb) rename to contact_staff_notifications;
revoke all on function private.contact_staff_notifications(text,jsonb) from public,anon,authenticated,service_role;
create function public.contact_staff_action(operation text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; t public.contact_threads; target uuid; rid uuid; fp bytea; previous public.contact_staff_commands;
begin
  if not private.is_contact_staff() then raise exception 'Contact access denied' using errcode='42501'; end if;
  if operation='assign' then
    if not (payload ? 'assigned_to') or payload->>'revision' is null or payload->>'request_id' is null then return jsonb_build_object('error','invalid'); end if;
    target:=(payload->>'assigned_to')::uuid; rid:=(payload->>'request_id')::uuid;
    select * into t from public.contact_threads where id=(payload->>'id')::uuid for update;
    if not found then return jsonb_build_object('error','not_found'); end if;
    fp:=sha256(convert_to(jsonb_build_array(operation,payload)::text,'UTF8'));
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || rid::text,0));
    select * into previous from public.contact_staff_commands where actor_id=auth.uid() and request_id=rid;
    if found then
      if previous.fingerprint<>fp then return jsonb_build_object('error','conflict'); end if;
      return previous.result;
    end if;
    if t.revision<>(payload->>'revision')::integer then return jsonb_build_object('error','conflict'); end if;
    if target is not null then
      perform m.id from public.members m join public.contact_staff s on s.member_id=m.id where m.id=target and m.status='active' for share of m,s;
      if not found then return jsonb_build_object('error','invalid_assignee'); end if;
    end if;
    update public.contact_threads set assigned_to=target,revision=revision+1 where id=t.id;
    result:=jsonb_build_object('id',t.id,'assigned_to',target,'revision',t.revision+1);
    insert into public.contact_staff_commands(actor_id,request_id,thread_id,operation,before_state,fingerprint,result)
      values(auth.uid(),rid,t.id,operation,jsonb_build_object('assigned_to',t.assigned_to,'revision',t.revision),fp,result);
    return result;
  end if;
  result:=private.contact_staff_notifications(operation,payload);
  if result ? 'error' then return result; end if;
  if operation='list' then
    select result || jsonb_build_object('threads',coalesce(jsonb_agg(q.value || jsonb_build_object(
      'assigned_to',t.assigned_to,'assignee_name',m.display_name,
      'assignee_active',coalesce(m.status='active' and s.member_id is not null,false))),'[]')) into result
      from jsonb_array_elements(result->'threads') q join public.contact_threads t on t.id=(q.value->>'id')::uuid
      left join public.members m on m.id=t.assigned_to left join public.contact_staff s on s.member_id=t.assigned_to;
    result:=result || jsonb_build_object('assignees',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'name',m.display_name) order by m.display_name,m.id)
      from public.members m join public.contact_staff s on s.member_id=m.id where m.status='active'),'[]'));
  elsif operation='read' then
    select result || jsonb_build_object('thread',(result->'thread') || jsonb_build_object('assigned_to',t.assigned_to,
      'assignee_name',m.display_name,'assignee_active',coalesce(m.status='active' and s.member_id is not null,false))) into result
      from public.contact_threads t left join public.members m on m.id=t.assigned_to
      left join public.contact_staff s on s.member_id=t.assigned_to where t.id=(payload->>'id')::uuid;
  end if;
  return result;
end;
$$;
revoke all on function public.contact_staff_action(text,jsonb) from public,anon;
grant execute on function public.contact_staff_action(text,jsonb) to authenticated;
