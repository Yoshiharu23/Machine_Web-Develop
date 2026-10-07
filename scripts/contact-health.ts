import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database.ts";
import { localClients } from "./lib/local-supabase.ts";
import { externalContactConfig } from "./lib/contact-external-config.ts";
import { contactHealth } from "./lib/contact-health.ts";
async function main() {
  const args = process.argv.slice(2), mode = args[0] ?? "--check";
  if (args.length > 1 || !["--check", "--local", "--staging"].includes(mode)) throw new Error();
  if (mode === "--check") {
    console.log("通知監視は --local または --staging で実行します。接続・送信は行っていません。"); return;
  }
  const config = mode === "--staging" ? externalContactConfig(process.env) : null;
  const db = config ? createClient<Database>(config.dbUrl, config.dbKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) : localClients().admin;
  const result = await db.rpc("contact_notification_health").abortSignal(AbortSignal.timeout(10000));
  if (result.error) throw new Error();
  const health = contactHealth(result.data);
  console.log(JSON.stringify(health));
  if (health.attention) process.exitCode = 2;
}
main().catch(() => { console.error("通知監視に失敗しました。設定・接続・SQL適用状況を確認してください。"); process.exitCode = 1; });
