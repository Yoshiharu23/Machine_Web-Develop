-- B08: SECURITY INVOKERでRLSを適用。件数も同じ可視集合から計算する。
create function public.search_materials(
  keyword text default '', department_filter text default '', year_filter text default '',
  category_filter text default '', tag_filter text default '', sort_order text default 'newest', page_number integer default 1
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare result jsonb;
begin
  if not private.is_active_member() then raise exception 'Forbidden' using errcode = '42501'; end if;
  if keyword is null or char_length(keyword) > 100 or tag_filter is null or char_length(tag_filter) > 40
    or department_filter is null or department_filter not in ('', 'common', 'finance', 'ai-data', 'app-development')
    or category_filter is null or category_filter not in ('', 'study', 'planning', 'minutes', 'reference', 'other')
    or year_filter is null or not (year_filter in ('', 'none') or year_filter ~ '^(19[0-9]{2}|[2-9][0-9]{3})$')
    or sort_order is null or sort_order not in ('newest', 'oldest')
    or page_number is null or page_number < 1 or page_number > 10000 then
    raise exception 'Invalid filter' using errcode = '22023';
  end if;
  with visible as materialized (
    select m.id, m.title, m.description, m.file_type, m.academic_year, m.category_id, m.tags, m.created_at,
      coalesce((select jsonb_agg(d.department_id order by d.department_id) from public.material_departments d where d.material_id = m.id), '[]') as department_ids
    from public.materials m
    where (keyword = '' or strpos(lower(m.title || E'\n' || m.description || E'\n' || array_to_string(m.tags, E'\n')), lower(keyword)) > 0)
      and (department_filter = '' or (department_filter = 'common' and not exists(select 1 from public.material_departments d where d.material_id = m.id))
        or exists(select 1 from public.material_departments d where d.material_id = m.id and d.department_id = department_filter))
      and (year_filter = '' or (year_filter = 'none' and m.academic_year is null) or m.academic_year::text = year_filter)
      and (category_filter = '' or m.category_id = category_filter)
      and (tag_filter = '' or tag_filter = any(m.tags))
  ), paged as (
    select * from visible order by
      case when sort_order = 'newest' then created_at end desc,
      case when sort_order = 'oldest' then created_at end asc, id
    limit 12 offset (page_number - 1) * 12
  )
  select jsonb_build_object('total', (select count(*) from visible), 'items', coalesce((
    select jsonb_agg(to_jsonb(p) order by
      case when sort_order = 'newest' then p.created_at end desc,
      case when sort_order = 'oldest' then p.created_at end asc, p.id) from paged p
  ), '[]')) into result;
  return result;
end;
$$;
revoke all on function public.search_materials(text,text,text,text,text,text,integer) from public, anon;
grant execute on function public.search_materials(text,text,text,text,text,text,integer) to authenticated;
