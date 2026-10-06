import type { ContactLinks } from "./contact-notifications.ts";
export type ExternalContactConfig = {
  dbUrl: string; dbKey: string; links: ContactLinks;
  resendKey: string; from: string; slackWebhook: string; enabled: boolean;
};
export function externalContactConfig(env: Record<string, string | undefined>): ExternalContactConfig {
  // 秘密値を含むURL解析エラーも呼び出し元へ渡さない。
  try {
    if (env.CONTACT_WORKER_ENV !== "staging") throw new Error();
    const ref = env.CONTACT_SUPABASE_PROJECT_REF ?? "";
    if (!/^[a-z0-9]{20}$/.test(ref)) throw new Error();
    const dbUrl = `https://${ref}.supabase.co`;
    if (env.CONTACT_SUPABASE_URL !== dbUrl) throw new Error();
    const dbKey = env.CONTACT_SUPABASE_SECRET_KEY ?? "";
    if (!/^sb_secret_[A-Za-z0-9_-]+$/.test(dbKey)) {
      const parts = dbKey.split(".");
      if (parts.length !== 3 || parts.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) throw new Error();
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
      if (payload.role !== "service_role" || payload.ref !== ref) throw new Error();
    }
    const origin = new URL(env.CONTACT_SITE_ORIGIN ?? "");
    if (origin.protocol !== "https:" || origin.origin !== env.CONTACT_SITE_ORIGIN || origin.username || origin.password || !origin.hostname.includes(".") || origin.hostname.endsWith(".localhost") || /^[\d.]+$/.test(origin.hostname)) throw new Error();
    function page(value: string | undefined) {
      const url = new URL(value ?? "");
      if (url.origin !== origin.origin || url.username || url.password || url.search || url.hash || /\/(local|preview)(\/|$)/.test(url.pathname)) throw new Error();
      return url.href;
    }
    const links = { requester: page(env.CONTACT_REQUESTER_URL), staff: page(env.CONTACT_STAFF_URL) };
    const from = env.CONTACT_MAIL_FROM ?? "";
    if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(from)) throw new Error();
    const resendKey = env.CONTACT_RESEND_API_KEY ?? "";
    if (!/^re_[A-Za-z0-9_-]+$/.test(resendKey)) throw new Error();
    const slack = new URL(env.CONTACT_SLACK_WEBHOOK_URL ?? "");
    if (slack.origin !== "https://hooks.slack.com" || slack.username || slack.password || slack.search || slack.hash || !/^\/services\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/[A-Za-z0-9]+$/.test(slack.pathname)) throw new Error();
    if (!["false", "true"].includes(env.CONTACT_DELIVERY_ENABLED ?? "false")) throw new Error();
    return { dbUrl, dbKey, links, from, resendKey, slackWebhook: slack.href, enabled: env.CONTACT_DELIVERY_ENABLED === "true" };
  } catch { throw new Error("通知設定が不足または不正です。docs/contact-notification-operations.mdを確認してください。"); }
}
