import { mkdir, appendFile } from "node:fs/promises";
import type { ContactJob, ContactNotification } from "./contact-notifications.ts";
// 接続先は固定のローカル受信箱・模擬Slackログのみ。
export async function deliverLocalNotification(job: ContactJob, notification: ContactNotification) {
    if (notification.channel === "slack") {
      await mkdir("tmp", { recursive: true });
      await appendFile("tmp/contact-slack.jsonl", JSON.stringify({ event_id: job.id, text: notification.text }) + "\n", { mode: 0o600 });
      return;
    }
    if (!notification.recipient?.endsWith("@example.test")) throw new Error("Local recipient required");
    const response = await fetch("http://127.0.0.1:54324/api/v1/send", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ From: { Email: "contact@example.test", Name: "Contact development" }, To: [{ Email: notification.recipient }],
        Subject: "問い合わせに返信が届きました", Text: notification.text + "\n返信はサイトから行ってください。このメールへの返信は受け付けていません。" }),
    });
    if (!response.ok) throw new Error("Local mail delivery failed");
}
