drop trigger if exists books_updated_at on public.books;
drop function if exists private.stamp_book_update();
drop table if exists public.books;
