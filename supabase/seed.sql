-- 開発・CIの公開部門マスター。ログイン可能な架空ユーザーはdb:seedでAuth APIから作成。
insert into public.departments (id, name) values
  ('finance', 'ファイナンス'),
  ('ai-data', 'AI・データ'),
  ('app-development', 'アプリ開発')
on conflict (id) do update set name = excluded.name;
