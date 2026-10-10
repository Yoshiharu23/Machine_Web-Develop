-- B07: AI検索用の本文取り込み基盤。外部AIサービスとの接続は後続で追加する。
create table public.material_contents (
  material_id uuid primary key references public.materials(id) on delete cascade,
  drive_file_id text unique,
  drive_revision text,
  content_hash text,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'ready', 'failed', 'unsupported')),
  mime_type text,
  extracted_at timestamptz,
  error_code text,
  updated_at timestamptz not null default now(),
  check (drive_file_id is null or char_length(drive_file_id) between 1 and 512),
  check (content_hash is null or char_length(content_hash) between 1 and 128),
  check (mime_type is null or char_length(mime_type) between 1 and 255),
  check (error_code is null or char_length(error_code) between 1 and 100)
);

create table public.material_chunks (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null check (char_length(content) between 1 and 12000),
  page_number integer check (page_number is null or page_number > 0),
  section_title text check (section_title is null or char_length(section_title) between 1 and 500),
  content_hash text not null check (char_length(content_hash) between 1 and 128),
  created_at timestamptz not null default now(),
  unique (material_id, chunk_index)
);

create index material_chunks_material_idx on public.material_chunks(material_id, chunk_index);
create index material_contents_status_idx on public.material_contents(status, updated_at);

alter table public.material_contents enable row level security;
alter table public.material_chunks enable row level security;
revoke all on public.material_contents, public.material_chunks from public, anon, authenticated;
grant all on public.material_contents, public.material_chunks to service_role;

comment on table public.material_contents is
  'Drive本文の取り込み状態。会員へ直接公開せず、source_statusとACLを通じて検索対象を制限する。';
comment on table public.material_chunks is
  '検索用に分割した資料本文。資料の閲覧権限を持たない利用者へ直接公開しない。';

-- 外部AIなしで検証できる最小検索。SECURITY DEFINER内でも閲覧ACLを明示的に再確認する。
create function public.search_material_content(
  keyword text default '', page_number integer default 1
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if not private.is_active_member() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if keyword is null or char_length(btrim(keyword)) = 0 or char_length(keyword) > 200
    or page_number is null or page_number < 1 or page_number > 10000 then
    raise exception 'Invalid search' using errcode = '22023';
  end if;

  with query as (
    select lower(btrim(keyword)) as phrase
  ), terms as (
    select distinct lower(term) as term
    from query, regexp_split_to_table(query.phrase, '[[:space:]]+') as term
    where char_length(term) > 0
  ), visible as (
    select m.id, m.title, m.description, m.file_type, m.academic_year, m.category_id,
      m.file_url, c.chunk_index, c.content, c.page_number as chunk_page_number, c.section_title,
      (case when strpos(lower(m.title || E'\n' || m.description), query.phrase) > 0 then 4 else 0 end
        + (select count(*)::integer from terms where strpos(lower(m.title || E'\n' || m.description || E'\n' || c.content), terms.term) > 0)
        + case when strpos(lower(c.content), query.phrase) > 0 then 3 else 0 end) as score
    from public.materials m
    join public.material_contents mc on mc.material_id = m.id and mc.status = 'ready'
    join public.material_chunks c on c.material_id = m.id
    cross join query
    where m.deleted_at is null and m.source_status = 'verified'
      and private.can_read_material_acl(m.id)
      and (strpos(lower(m.title || E'\n' || m.description || E'\n' || c.content), query.phrase) > 0
        or exists(select 1 from terms where strpos(lower(m.title || E'\n' || m.description || E'\n' || c.content), terms.term) > 0))
  ), grouped as (
    select id, max(title) as title, max(description) as description, max(file_type) as file_type,
      max(academic_year) as academic_year, max(category_id) as category_id, max(file_url) as file_url,
      max(score) as score,
      jsonb_agg(jsonb_build_object('content', content, 'page_number', chunk_page_number,
        'section_title', section_title) order by score desc, chunk_index) as matches
    from visible group by id
  ), paged as (
    select *, jsonb_path_query_array(matches, '$[0 to 2]') as top_matches
    from grouped order by score desc, title, id
    limit 12 offset (page_number - 1) * 12
  )
  select jsonb_build_object(
    'total', (select count(*) from grouped),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'id', id, 'title', title, 'description', description, 'file_type', file_type,
      'academic_year', academic_year, 'category_id', category_id, 'file_url', file_url,
      'score', score, 'matches', top_matches
    ) order by score desc, title, id) from paged), '[]')
  ) into result;
  return result;
end;
$$;
revoke all on function public.search_material_content(text, integer) from public, anon;
grant execute on function public.search_material_content(text, integer) to authenticated;

create function public.list_searchable_material_ids()
returns uuid[]
language sql stable security invoker set search_path = ''
as $$
  select coalesce(array_agg(m.id order by m.id), '{}'::uuid[])
  from public.materials m
  join public.material_contents mc on mc.material_id = m.id and mc.status = 'ready'
  where m.deleted_at is null and m.source_status = 'verified'
    and private.can_read_material_acl(m.id);
$$;
revoke all on function public.list_searchable_material_ids() from public, anon;
grant execute on function public.list_searchable_material_ids() to authenticated;

create function public.list_searchable_materials()
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if not private.is_active_member() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'title', m.title, 'description', m.description, 'file_type', m.file_type,
      'academic_year', m.academic_year, 'category_id', m.category_id, 'file_url', m.file_url,
      'score', 0, 'matches', '[]'::jsonb
    ) order by m.id)
    from public.materials m
    join public.material_contents mc on mc.material_id = m.id and mc.status = 'ready'
    where m.deleted_at is null and m.source_status = 'verified'
      and private.can_read_material_acl(m.id)
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.list_searchable_materials() from public, anon;
grant execute on function public.list_searchable_materials() to authenticated;
