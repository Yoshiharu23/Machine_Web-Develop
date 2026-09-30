-- B08は検索関数だけを削除。資料、ACL、B07の確認待ち制限は保持する。
drop function public.search_materials(text,text,text,text,text,text,integer);
