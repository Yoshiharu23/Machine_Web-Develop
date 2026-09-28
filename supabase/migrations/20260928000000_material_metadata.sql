-- B06: 分類は閲覧権限ではない。ACLはB04のaccess_resources/resource_grantsを正本とする。
create function private.valid_material_url(value text) returns boolean
language sql immutable set search_path = '' as $$
  select char_length(value) between 1 and 2048
    and value !~ '[[:space:][:cntrl:]\\]'
    and value ~ '^https://([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]([a-z0-9-]*[a-z0-9])?(/[^[:space:]\\]*)?$';
$$;
create function private.valid_material_tags(value text[]) returns boolean
language sql immutable set search_path = '' as $$
  select cardinality(value) <= 20
    and (cardinality(value) = 0 or (array_ndims(value) = 1 and array_lower(value, 1) = 1))
    and not exists(select 1 from unnest(value) tag where tag is null or char_length(tag) not between 1 and 40
      or tag <> btrim(tag) or tag ~ '[[:cntrl:]]')
    and cardinality(value) = (select count(distinct tag collate "C") from unnest(value) tag);
$$;
revoke all on function private.valid_material_url(text), private.valid_material_tags(text[]) from public;
grant execute on function private.valid_material_url(text), private.valid_material_tags(text[]) to authenticated, service_role;

create table public.material_categories (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{0,39}$'),
  name text not null unique check (char_length(name) between 1 and 80 and name = btrim(name))
);
insert into public.material_categories(id, name) values
  ('study', '勉強会'), ('planning', '企画'), ('minutes', '議事録'), ('reference', '参考資料'), ('other', 'その他');

create table public.materials (
  id uuid primary key references public.access_resources(id),
  title text not null check (char_length(title) between 1 and 200 and title = btrim(title) and title !~ '[[:cntrl:]]'),
  description text not null default '' check (char_length(description) <= 5000 and description = btrim(description)),
  file_url text not null unique check (private.valid_material_url(file_url)),
  file_type text not null check (file_type in ('pdf', 'colab', 'youtube', 'other')),
  academic_year integer check (academic_year between 1900 and 9999),
  category_id text not null references public.material_categories(id),
  tags text[] not null default '{}' check (private.valid_material_tags(tags)),
  -- 更新の担当部門。nullは全部門共通。分類・閲覧範囲からは導出しない。
  managed_department_id text references public.departments(id),
  created_by uuid not null references public.members(id),
  updated_by uuid not null references public.members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  deleted_by uuid references public.members(id),
  check ((deleted_at is null) = (deleted_by is null)),
  check (updated_at >= created_at and (deleted_at is null or deleted_at >= created_at)),
  check (file_type <> 'colab' or file_url ~ '^https://colab\.research\.google\.com/'),
  check (file_type <> 'youtube' or file_url ~ '^https://(www\.|m\.)?youtube\.com/|^https://youtu\.be/')
);
create table public.material_departments (
  material_id uuid not null references public.materials(id) on delete cascade,
  department_id text not null references public.departments(id),
  primary key(material_id, department_id)
);
create index material_departments_department_idx on public.material_departments(department_id, material_id);
create index materials_listing_idx on public.materials(updated_at desc, id) where deleted_at is null;
create index materials_category_year_idx on public.materials(category_id, academic_year) where deleted_at is null;

create function private.stamp_material_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id or new.created_by <> old.created_by or new.created_at <> old.created_at then
    raise exception 'Material identity and creation fields are immutable' using errcode = '22023';
  end if;
  new.updated_at := greatest(clock_timestamp(), old.updated_at);
  return new;
end;
$$;
revoke all on function private.stamp_material_update() from public;
create trigger material_updated_at before update on public.materials
  for each row execute function private.stamp_material_update();

alter table public.material_categories enable row level security;
alter table public.materials enable row level security;
alter table public.material_departments enable row level security;
revoke all on public.material_categories, public.materials, public.material_departments from anon, authenticated;
grant select on public.material_categories, public.materials, public.material_departments to anon, authenticated;
grant all on public.material_categories, public.materials, public.material_departments to service_role;
create policy category_read on public.material_categories for select to authenticated
  using ((select private.is_active_member()));
create policy material_read on public.materials for select to authenticated
  using (deleted_at is null and exists(select 1 from public.access_resources r where r.id = materials.id));
create policy material_department_read on public.material_departments for select to authenticated
  using (exists(select 1 from public.materials m where m.id = material_departments.material_id));
-- B07/B23の認可・監査つき更新処理ができるまでは、運用者にも直接書込権限を与えない。
comment on table public.materials is '資料メタデータ。本文は保存しない。idはB04 ACLと1対1。非表示は復元可能。';
comment on table public.material_departments is '検索用の分類。0件は全部門共通、複数件を許可。閲覧権限を付与しない。';
