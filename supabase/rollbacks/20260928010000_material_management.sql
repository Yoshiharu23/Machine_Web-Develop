-- B07前半の逆DDL。実確定は監査・送信記録を失うためバックアップと承認が必要。
drop function public.mutate_material(uuid,uuid,text,integer,jsonb,text,text);
drop function public.list_managed_materials(integer,uuid);
drop function private.can_read_material_acl(uuid);
drop function private.can_manage_material_scope(text);
drop table public.material_requests;
drop table public.material_audit;
drop policy material_read on public.materials;
alter table public.materials drop column revision, drop column source_status;
create policy material_read on public.materials for select to authenticated using (
  deleted_at is null and exists(select 1 from public.access_resources r where r.id = materials.id));
