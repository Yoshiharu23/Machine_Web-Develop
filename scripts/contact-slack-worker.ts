import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database.ts";
import { slackContactConfig } from "../src/features/contact-slack/config.ts";
import { slackContactDelivery, type SlackContactJob } from "./lib/slack-contact-delivery.ts";
import { contactWorkerLoop } from "./lib/contact-worker-loop.ts";
async function main() {
  const args = process.argv.slice(2), mode = args[0] ?? "--check";
  if (args.length > 1 || !["--check", "--send", "--watch"].includes(mode)) throw new Error();
  const config = slackContactConfig(process.env); if (!config || config.local) throw new Error();
  if (mode === "--check") { console.log("設定の形式確認が完了。DB・Slackには接続していません。"); return; }
  if (process.env.CONTACT_SLACK_DELIVERY_ENABLED !== "1") throw new Error();
  const db = createClient<Database>(config.dbUrl, config.dbKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (url, init) => fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(5000) }) } });
  const deliver = slackContactDelivery(config);
  const batch = async () => {
    const r = await db.rpc("lease_slack_contact"); if (r.error) throw new Error();
    if (!r.data) { console.log(JSON.stringify({ processed: 0 })); return; }
    const job = r.data as SlackContactJob; let channel = job.channel_id;
    const checkpoint = async (value: string | null) => { const c = await db.rpc("checkpoint_slack_contact", { target: job.id, lease: job.lease_token, channel: value }); if (c.error || !c.data) throw new Error(); channel = value; };
    let success = false;
    try { channel = await deliver(job, checkpoint); success = true; } catch { /* 生のSlack応答・本文・コードをログに出さない。 */ }
    const done = await db.rpc("finish_slack_contact", { target: job.id, lease: job.lease_token, channel, success });
    console.log(JSON.stringify({ processed: 1, success: success && !done.error && done.data }));
    if (mode === "--send" && (!success || done.error || !done.data)) process.exitCode = 1;
  };
  if (mode === "--send") { await batch(); return; }
  const stop = new AbortController(), shutdown = () => stop.abort();
  process.on("SIGINT", shutdown); process.on("SIGTERM", shutdown);
  try { await contactWorkerLoop(async () => { try { await batch(); } catch { console.error("受付処理に失敗。次の周期で再確認します。"); } }, stop.signal); }
  finally { process.off("SIGINT", shutdown); process.off("SIGTERM", shutdown); }
}
main().catch(() => { console.error("Slack受付を開始できません。設定・接続を確認してください。"); process.exitCode = 1; });
