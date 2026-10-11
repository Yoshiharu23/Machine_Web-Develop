-- B14: 元の基本情報は本人限定のまま、同意した項目だけを専用RPCで投影する。
create table public.member_directory_settings (
 member_id uuid primary key references public.members(id) on delete cascade,
 listed boolean not null default false,
 shared_fields text[] not null default '{}'
   check (shared_fields <@ array['university','faculty','academic_department','study_year','departments','bio','photo']::text[] and array_position(shared_fields,null) is null),
 bio text not null default '' check (char_length(bio) <= 500),
 photo_path text check (photo_path is null or photo_path ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}\.webp$'),
 revision integer not null default 0 check (revision >= 0),
 consent_at timestamptz,
 check (not listed or consent_at is not null)
);
create table public.profile_audit (
 id uuid primary key default gen_random_uuid(),
 member_id uuid not null, actor_id uuid, occurred_at timestamptz not null default clock_timestamp(),
 action text not null, changed_fields text[] not null default '{}',
 listed boolean, shared_fields text[], actor_kind text not null
);
create index profile_audit_member_time on public.profile_audit(member_id,occurred_at desc);
create table public.profile_photo_cleanup (
 path text primary key, eligible_at timestamptz not null default '-infinity'::timestamptz
);
alter table public.member_directory_settings enable row level security;
alter table public.profile_audit enable row level security;
alter table public.profile_photo_cleanup enable row level security;
revoke all on public.member_directory_settings, public.profile_audit, public.profile_photo_cleanup from public,anon,authenticated;
grant select on public.member_directory_settings,public.profile_audit to authenticated;
grant all on public.member_directory_settings,public.profile_audit,public.profile_photo_cleanup to service_role;
create policy directory_settings_self on public.member_directory_settings for select to authenticated
 using (member_id=(select auth.uid()) and (select private.is_active_member()));
create policy profile_audit_self on public.profile_audit for select to authenticated
 using (member_id=(select auth.uid()) and (select private.is_active_member()));

-- Storageはアプリの認証・同意検査を通るサーバーだけが操作する。署名URLは発行しない。
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('member-photos','member-photos',false,524288,array['image/webp']);

create function private.audit_profile() returns trigger language plpgsql security definer set search_path='' as $$
declare before_row jsonb; after_row jsonb; changed text[]; old_path text; new_path text;
begin
 before_row := case when tg_op='INSERT' then '{}'::jsonb else to_jsonb(old) end;
 after_row := case when tg_op='DELETE' then '{}'::jsonb else to_jsonb(new) end;
 select coalesce(array_agg(k order by k),'{}') into changed from jsonb_object_keys(before_row || after_row) k
 where k not in ('member_id','revision','consent_at') and before_row->k is distinct from after_row->k;
 if cardinality(changed)>0 then
   insert into public.profile_audit(member_id,actor_id,action,changed_fields,listed,shared_fields,actor_kind)
   values (coalesce(new.member_id,old.member_id),auth.uid(),tg_table_name||':'||lower(tg_op),changed,
    case when tg_table_name='member_directory_settings' then (after_row->>'listed')::boolean end,
    case when tg_table_name='member_directory_settings' then array(select jsonb_array_elements_text(after_row->'shared_fields')) end,
    case when auth.uid() is null then 'service' else 'member' end);
 end if;
 old_path:=before_row->>'photo_path'; new_path:=after_row->>'photo_path';
 if old_path is not null and old_path is distinct from new_path then
   insert into public.profile_photo_cleanup(path) values(old_path) on conflict(path) do update set eligible_at='-infinity'::timestamptz;
 end if;
 return coalesce(new,old);
end $$;
revoke all on function private.audit_profile() from public,anon,authenticated;
create trigger profile_basic_audit after insert or update or delete on public.member_profiles for each row execute function private.audit_profile();
create trigger profile_directory_audit after insert or update or delete on public.member_directory_settings for each row execute function private.audit_profile();

create function private.hide_inactive_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status <> 'active' and old.status is distinct from new.status then
   update public.member_directory_settings set listed=false,shared_fields='{}',consent_at=null,revision=revision+1 where member_id=new.id;
 end if;
 return new;
end $$;
revoke all on function private.hide_inactive_profile() from public,anon,authenticated;
create trigger member_hide_profile after update of status on public.members for each row execute function private.hide_inactive_profile();

create function private.save_member_directory(operation text,expected_revision integer,payload jsonb default '{}')
returns public.member_directory_settings language plpgsql security definer set search_path='' as $$
declare subject uuid:=auth.uid(); s public.member_directory_settings; fields text[]; photo_key text;
begin
 perform 1 from public.members where id=subject and status='active' for update;
 if not found then raise exception 'Active member required' using errcode='42501'; end if;
 insert into public.member_directory_settings(member_id) values(subject) on conflict do nothing;
 select * into s from public.member_directory_settings where member_id=subject for update;
 if expected_revision is null or expected_revision<>s.revision then raise exception 'Stale profile' using errcode='40001'; end if;
 if jsonb_typeof(payload)<>'object' or payload is null then raise exception 'Invalid payload' using errcode='22023'; end if;
 if operation='save' then
   if (select count(*) from jsonb_object_keys(payload))<>3 or not(payload ?& array['listed','shared_fields','bio'])
     or jsonb_typeof(payload->'listed')<>'boolean' or jsonb_typeof(payload->'shared_fields')<>'array'
     or jsonb_typeof(payload->'bio')<>'string' or char_length(payload->>'bio')>500
     then raise exception 'Invalid settings' using errcode='22023'; end if;
   fields:=array(select distinct jsonb_array_elements_text(payload->'shared_fields'));
   if not(fields <@ array['university','faculty','academic_department','study_year','departments','bio','photo']::text[]) or array_position(fields,null) is not null then
     raise exception 'Invalid shared fields' using errcode='22023'; end if;
   update public.member_directory_settings set listed=(payload->>'listed')::boolean,
     shared_fields=case when (payload->>'listed')::boolean then fields else '{}' end,
     bio=btrim(payload->>'bio'),consent_at=case when (payload->>'listed')::boolean then clock_timestamp() end,revision=revision+1 where member_id=subject returning * into s;
 elsif operation='erase' then
   if payload<>'{}'::jsonb then raise exception 'Invalid payload' using errcode='22023'; end if;
   delete from public.member_profiles where member_id=subject;
   update public.member_directory_settings set listed=false,shared_fields='{}',bio='',photo_path=null,consent_at=null,revision=revision+1 where member_id=subject returning * into s;
 elsif operation='photo' then
   if (select count(*) from jsonb_object_keys(payload))<>1 or not(payload ? 'path') or jsonb_typeof(payload->'path') not in ('string','null') then raise exception 'Invalid photo' using errcode='22023'; end if;
   photo_key:=payload->>'path';
   if photo_key is not null and (photo_key !~ ('^'||subject::text||'/[a-f0-9-]{36}\.webp$') or not exists(select 1 from storage.objects o where o.bucket_id='member-photos' and o.name=photo_key) or not exists(select 1 from public.profile_photo_cleanup q where q.path=photo_key and q.eligible_at>clock_timestamp())) then raise exception 'Invalid photo' using errcode='22023'; end if;
   update public.member_directory_settings set photo_path=photo_key,revision=revision+1 where member_id=subject returning * into s;
   delete from public.profile_photo_cleanup where profile_photo_cleanup.path=photo_key;
 else raise exception 'Invalid operation' using errcode='22023';
 end if;
 return s;
end $$;
create function public.save_member_directory(operation text,expected_revision integer,payload jsonb default '{}') returns public.member_directory_settings language sql security invoker set search_path='' as $$ select private.save_member_directory(operation,expected_revision,payload) $$;
revoke all on function private.save_member_directory(text,integer,jsonb),public.save_member_directory(text,integer,jsonb) from public,anon;
grant execute on function private.save_member_directory(text,integer,jsonb),public.save_member_directory(text,integer,jsonb) to authenticated;

create function private.member_directory(keyword text default '',department_filter text default '',year_filter text default '',page_number integer default 1)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not private.is_active_member() then raise exception 'Active member required' using errcode='42501'; end if;
 if keyword is null or char_length(keyword)>100 or department_filter is null or year_filter is null or page_number is null or page_number not between 1 and 10000 then raise exception 'Invalid filter' using errcode='22023'; end if;
 with visible as (
   select m.id,m.display_name,
    case when 'university'=any(s.shared_fields) then p.university end university,
    case when 'faculty'=any(s.shared_fields) then p.faculty end faculty,
    case when 'academic_department'=any(s.shared_fields) then p.academic_department end academic_department,
    case when 'study_year'=any(s.shared_fields) then p.study_year end study_year,
    case when 'bio'=any(s.shared_fields) then s.bio end bio,
    ('photo'=any(s.shared_fields) and s.photo_path is not null) has_photo,
    case when 'departments'=any(s.shared_fields) then array(select d.department_id from public.department_memberships d where d.member_id=m.id order by d.department_id) else '{}'::text[] end departments
   from public.member_directory_settings s join public.members m on m.id=s.member_id left join public.member_profiles p on p.member_id=m.id where s.listed and m.status='active'
 ), filtered as (
   select * from visible where (keyword='' or strpos(lower(display_name),lower(keyword))>0 or strpos(lower(coalesce(university,'')),lower(keyword))>0)
     and (department_filter='' or department_filter=any(departments)) and (year_filter='' or year_filter=study_year)
 ), paged as (select * from filtered order by display_name,id limit 20 offset ((page_number-1)*20))
 select jsonb_build_object('total',(select count(*) from filtered),'items',coalesce((select jsonb_agg(to_jsonb(paged) order by display_name,id) from paged),'[]'::jsonb)) into result;
 return result;
end $$;
create function public.member_directory(keyword text default '',department_filter text default '',year_filter text default '',page_number integer default 1)
returns jsonb language sql stable security invoker set search_path='' as $$ select private.member_directory(keyword,department_filter,year_filter,page_number) $$;
revoke all on function private.member_directory(text,text,text,integer),public.member_directory(text,text,text,integer) from public,anon;
grant execute on function private.member_directory(text,text,text,integer),public.member_directory(text,text,text,integer) to authenticated;

-- パスを知っていてもStorageへ直接アクセス不可。画像ルートが都度この認可を行う。
create function private.member_photo_path(target uuid) returns text language sql stable security definer set search_path='' as $$
 select s.photo_path from public.member_directory_settings s join public.members m on m.id=s.member_id
 where s.member_id=target and m.status='active' and private.is_active_member()
 and (target=auth.uid() or (s.listed and 'photo'=any(s.shared_fields)))
$$;
create function public.member_photo_path(target uuid) returns text language sql stable security invoker set search_path='' as $$ select private.member_photo_path(target) $$;
revoke all on function private.member_photo_path(uuid),public.member_photo_path(uuid) from public,anon;
grant execute on function private.member_photo_path(uuid),public.member_photo_path(uuid) to authenticated;
