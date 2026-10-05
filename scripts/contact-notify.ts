import { deliverLocalNotification } from "./lib/contact-notification-delivery.ts";
import { localClients } from "./lib/local-supabase.ts";
import { dispatchContactEvents } from "./lib/contact-notifications.ts";
// 接続先・送信先はローカル固定。外部Slackへの投稿やSMTPリレーはしない。
async function main() {
  if (process.argv.length !== 2) throw new Error("引数は受け付けません。ローカル検証専用です。");
  const { admin } = localClients();
  const counts = await dispatchContactEvents(admin, deliverLocalNotification);
  console.log(JSON.stringify(counts));
  if (counts.failed || counts.unconfirmed) process.exitCode = 1;
}
main().catch(() => { console.error("ローカル通知処理に失敗しました。DB・受信箱の起動状態を確認してください。"); process.exitCode = 1; });
