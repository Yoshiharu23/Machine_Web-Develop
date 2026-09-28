-- B06の逆DDL。資料メタデータを失うため、実適用はバックアップ・承認後にトランザクション内で行う。
-- CASCADEを付けない。後続機能が依存していれば停止する。B04の会員・ACL・監査は削除しない。
drop table public.material_departments;
drop table public.materials;
drop table public.material_categories;
drop function private.stamp_material_update();
drop function private.valid_material_tags(text[]);
drop function private.valid_material_url(text);
