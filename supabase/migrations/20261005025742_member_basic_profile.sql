-- B14-02: 任意の基本情報。認可用の所属・役割とは分離する。
create table public.member_profiles (
  member_id uuid primary key references public.members(id) on delete cascade,
  university text check (university is null or (char_length(university) <= 100 and char_length(btrim(university)) > 0)),
  faculty text check (faculty is null or (char_length(faculty) <= 100 and char_length(btrim(faculty)) > 0)),
  academic_department text check (academic_department is null or (char_length(academic_department) <= 100 and char_length(btrim(academic_department)) > 0)),
  study_year text check (study_year is null or study_year in ('b1','b2','b3','b4','b5','b6','m1','m2','d1','d2','d3','other'))
);
alter table public.member_profiles enable row level security;
revoke all on public.member_profiles from public, anon, authenticated;
grant select, insert, update on public.member_profiles to authenticated;
grant all on public.member_profiles to service_role;
create policy profile_self_read on public.member_profiles for select to authenticated
  using (member_id = (select auth.uid()) and (select private.is_active_member()));
create policy profile_self_create on public.member_profiles for insert to authenticated
  with check (member_id = (select auth.uid()) and (select private.is_active_member()));
create policy profile_self_edit on public.member_profiles for update to authenticated
  using (member_id = (select auth.uid()) and (select private.is_active_member()))
  with check (member_id = (select auth.uid()) and (select private.is_active_member()));
comment on table public.member_profiles is 'B14-02: 本人のみ閲覧・編集する任意の基本情報。所属部門や運用権限を変更しない。';
