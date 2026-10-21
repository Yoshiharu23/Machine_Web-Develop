-- 蔵書に該当部門を紐づける。NULLは全部門共通を表す。
alter table public.books
  add column department_id text references public.departments(id) on delete set null;

create index books_department_id_idx on public.books (department_id);
