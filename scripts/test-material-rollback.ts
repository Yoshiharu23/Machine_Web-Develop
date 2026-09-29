import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { readLocalStatus } from "./lib/local-supabase.ts";

if (process.argv.length !== 2) throw new Error("接続先や追加引数は受け付けません。");
readLocalStatus(); // 起動中のローカル環境を検証。本番URL・管理キーを入力にしない。
const migration = readFileSync("supabase/migrations/20260928000000_material_metadata.sql", "utf8");
const rollback = readFileSync("supabase/rollbacks/20260928000000_material_metadata.sql", "utf8");
const managementMigration = readFileSync("supabase/migrations/20260928010000_material_management.sql", "utf8");
const managementRollback = readFileSync("supabase/rollbacks/20260928010000_material_management.sql", "utf8");
const libraryMigration = readFileSync("supabase/migrations/20260929000000_material_library.sql", "utf8");
const libraryRollback = readFileSync("supabase/rollbacks/20260929000000_material_library.sql", "utf8");
const sql = `begin;
set local lock_timeout = '5s';
${libraryRollback}
${managementRollback}
${rollback}
do $$ begin
  if to_regclass('public.materials') is not null or to_regclass('public.members') is null
    or to_regclass('public.access_resources') is null or to_regclass('public.access_audit') is null then
    raise exception 'B06 rollback boundary failed';
  end if;
end $$;
${migration}
${managementMigration}
${libraryMigration}
do $$ begin
  if (select count(*) from public.material_categories) <> 5
    or not (select relrowsecurity from pg_class where oid = 'public.materials'::regclass) then
    raise exception 'B06 reapply failed';
  end if;
end $$;
rollback;
-- 全DDLを取り消した後も、fixtureの資料・FK・RLSが元の状態であることを確認する。
do $$ begin
  if (select count(*) from public.materials where id::text like '06000000-%') <> 3 then
    raise exception 'B06 fixture preservation failed';
  end if;
end $$;`;
try {
  const run = (input: string) => execFileSync("docker", ["exec", "-i", "supabase_db_machine-web-develop", "psql", "-U", "postgres", "-d", "postgres", "-X", "-q", "-t", "-A", "-v", "ON_ERROR_STOP=1"], { input, stdio: ["pipe", "pipe", "pipe"], encoding: "utf8" });
  const fingerprint = ["materials", "material_departments", "material_categories", "material_audit", "material_requests", "members", "access_resources", "resource_grants", "access_audit"].map((table) => `select md5(coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text)::text, '[]')) from public.${table} t;`).join("\n");
  const before = run(fingerprint);
  run(sql);
  if (run(fingerprint) !== before) throw new Error("Rollback changed existing data");
  console.log("B06/B07/B08 rollback/reapply verified inside a rolled-back local transaction; fixtures preserved.");
} catch {
  throw new Error("B06/B07/B08のローカル切り戻し検証に失敗しました。接続終了時にトランザクションは取り消されます。");
}
