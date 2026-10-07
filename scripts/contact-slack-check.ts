import { createClient } from "@supabase/supabase-js";
import type { Database } from "../src/types/database.ts";
import { slackContactConfig } from "../src/features/contact-slack/config.ts";
import { slackContactHealth, verifySlackContact } from "./lib/slack-contact-health.ts";
async function main() {
  const args = process.argv.slice(2), mode = args[0] ?? "--health";
  if (args.length > 1 || !["--health", "--verify"].includes(mode)) throw new Error("Usage: --health or --verify");
  // 受付停止中にも診断できる。環境変数や受付の有効・無効は変更しない。
  const config = slackContactConfig({ ...process.env, CONTACT_SLACK_ENABLED: "1" });
  if (!config || config.local) throw new Error("Staging configuration is incomplete");
  const db = createClient<Database>(config.dbUrl, config.dbKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, init) => fetch(url, { ...init, redirect: "error", signal: AbortSignal.timeout(5000) }) },
  });
  const health = await slackContactHealth(db);
  const connection = mode === "--verify" ? await verifySlackContact(config) : undefined;
  console.log(JSON.stringify({ health, connection }));
  if (health.needsAttention) process.exitCode = 1;
}
main().catch(() => {
  console.error("確認できませんでした。DB接続、Slackの接続先・権限・担当者、環境変数を確認してください。受付やチャンネルは変更していません。");
  process.exitCode = 1;
});
