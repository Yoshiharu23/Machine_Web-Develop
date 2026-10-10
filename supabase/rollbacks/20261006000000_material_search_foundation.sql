-- 本文検索基盤の逆DDL。資料本体より先に依存する関数・テーブルを削除する。
-- 本文・取り込み状態を失うため、共有環境での実適用にはバックアップと復旧計画が必要。
-- CASCADEは使わず、想定外の依存があれば停止する。
drop function public.list_searchable_materials();
drop function public.list_searchable_material_ids();
drop function public.search_material_content(text, integer);
drop table public.material_chunks;
drop table public.material_contents;
