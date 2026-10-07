import type { ExternalContactConfig } from "./contact-external-config.ts";
import type { ContactJob, ContactNotification } from "./contact-notifications.ts";
export function externalContactDelivery(config: ExternalContactConfig, request: typeof fetch = fetch) {
  if (!config.enabled) throw new Error("External delivery disabled");
  return async (job: ContactJob, notification: ContactNotification) => {
    try {
      const mail = notification.channel === "mail";
      if (mail && !notification.recipient) throw new Error();
      const response = await request(mail ? "https://api.resend.com/emails" : config.slackWebhook, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
        headers: mail ? { "Content-Type": "application/json", Authorization: `Bearer ${config.resendKey}`, "Idempotency-Key": `contact-reply/${job.id}` } : { "Content-Type": "application/json" },
        body: JSON.stringify(mail ? { from: config.from, to: [notification.recipient], subject: "問い合わせに返信が届きました",
          text: notification.text + "\n返信はサイトから行ってください。このメールへの返信は受け付けていません。" }
          : { text: notification.text, unfurl_links: false, unfurl_media: false }),
      });
      if (!response.ok) throw new Error();
      if (mail) {
        const result = await response.json() as { id?: unknown };
        if (typeof result.id !== "string" || !result.id) throw new Error();
      } else if ((await response.text()).trim() !== "ok") throw new Error();
    } catch { throw new Error("External notification delivery failed"); }
  };
}
