import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database.ts";
import { externalContactConfig } from "./lib/contact-external-config.ts";
import { externalContactDelivery } from "./lib/contact-external-delivery.ts";
import { dispatchContactEvents } from "./lib/contact-notifications.ts";
import { contactWorkerLoop } from "./lib/contact-worker-loop.ts";
async function main() {
  const args = process.argv.slice(2), mode = args[0] ?? "--check";
  if (args.length > 1 || !["--check", "--send", "--watch"].includes(mode)) throw new Error();
  const config = externalContactConfig(process.env);
  if (mode === "--check") { console.log("通知設定の形式確認が完了しました。接続・送信は行っていません。"); return; }
  const deliver = externalContactDelivery(config);
  const db = createClient<Database>(config.dbUrl, config.dbKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000), redirect: "error" }) },
  });
  const batch = async () => {
    const result = await dispatchContactEvents(db, deliver, undefined, config.links);
    console.log(JSON.stringify(result));
    if (mode === "--send" && (result.failed || result.unconfirmed)) process.exitCode = 1;
  };
  if (mode === "--send") { await batch(); return; }
  const stop = new AbortController();
  const shutdown = () => stop.abort();
  process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
  try {
    await contactWorkerLoop(async () => {
      try { await batch(); } catch { console.error("通知バッチが失敗しました。次の周期で再試行します。"); }
    }, stop.signal);
  } finally { process.off("SIGINT", shutdown); process.off("SIGTERM", shutdown); }
}
main().catch(() => { console.error("通知処理を開始・完了できませんでした。設定と接続状態を確認してください。"); process.exitCode = 1; });
