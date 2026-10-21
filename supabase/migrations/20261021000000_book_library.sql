-- 会員向けの蔵書一覧。概要は会員全員で更新できる。
create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  author text not null default '' check (char_length(author) <= 200),
  summary text not null default '' check (char_length(summary) <= 5000),
  created_by uuid not null references public.members(id),
  updated_by uuid not null references public.members(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index books_created_at_idx on public.books (created_at, id);

alter table public.books enable row level security;
revoke all on public.books from public, anon, authenticated;
grant select, insert, update on public.books to authenticated;
grant all on public.books to service_role;

create policy books_member_read on public.books for select to authenticated
  using ((select private.is_active_member()));

create policy books_member_create on public.books for insert to authenticated
  with check (
    (select private.is_active_member())
    and created_by = (select auth.uid())
    and updated_by = (select auth.uid())
  );

create policy books_member_edit on public.books for update to authenticated
  using ((select private.is_active_member()))
  with check ((select private.is_active_member()) and updated_by = (select auth.uid()));

create or replace function private.stamp_book_update()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger books_updated_at
before update on public.books
for each row execute function private.stamp_book_update();

comment on table public.books is 'サークルが保有する書籍。active会員が一覧を読み、概要を共同編集する。';
