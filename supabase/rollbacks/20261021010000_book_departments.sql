drop index if exists public.books_department_id_idx;
alter table public.books drop column if exists department_id;
