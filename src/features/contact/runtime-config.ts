import { readSupabasePublicConfig } from "../../lib/supabase/config.ts";
export type ContactRuntime = {
  mode: "local" | "staging"; url: string; key: string; origin: string;
  secret: string; cookie: string; secure: boolean; allowedEmails: string[];
  mailKey: string; mailFrom: string;
};
export function contactRuntime(env: Record<string, string | undefined>, mode: "local" | "staging"): ContactRuntime | null {
  try {
    if (env.CONTACT_SLACK_DM_ENABLED === "1" || env.CONTACT_SLACK_ENABLED === "1") return null;
    if (mode === "local") {
      if (env.NODE_ENV !== "development" || env.CONTACT_LOCAL_ENABLED !== "1" || !env.CONTACT_LOCAL_KEY || !env.CONTACT_CODE_SECRET) return null;
      return { mode, url: "http://127.0.0.1:54321", key: env.CONTACT_LOCAL_KEY, origin: "http://127.0.0.1:3102", secret: env.CONTACT_CODE_SECRET,
        cookie: "contact_session", secure: false, allowedEmails: [], mailKey: "", mailFrom: "contact@example.test" };
    }
    if (env.CONTACT_STAGING_ENABLED !== "1" || env.NEXT_PUBLIC_APP_ENV !== "staging") return null;
    const pub = readSupabasePublicConfig({ environment: "staging", projectRef: env.NEXT_PUBLIC_SUPABASE_PROJECT_REF,
      url: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY });
    const key = env.CONTACT_STAGING_SECRET_KEY ?? "";
    if (!/^sb_secret_[A-Za-z0-9_-]+$/.test(key)) {
      const parts = key.split(".");
      if (parts.length !== 3 || parts.some(p => !/^[A-Za-z0-9_-]+$/.test(p))) return null;
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString());
      if (payload.role !== "service_role" || payload.ref !== env.NEXT_PUBLIC_SUPABASE_PROJECT_REF) return null;
    }
    const origin = new URL(env.APP_ORIGIN ?? "");
    if (origin.protocol !== "https:" || origin.origin !== env.APP_ORIGIN || origin.username || origin.password || !origin.hostname.includes(".") || /^[\d.]+$/.test(origin.hostname) || origin.hostname.endsWith(".localhost")) return null;
    const secret = env.CONTACT_CODE_SECRET ?? "";
    if (!/^[a-f0-9]{64,128}$/i.test(secret)) return null;
    const email = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;
    const allowedEmails = [...new Set((env.CONTACT_STAGING_ALLOWED_EMAILS ?? "").split(",").map(s => s.trim().toLowerCase()))];
    if (allowedEmails.length > 20 || allowedEmails.some(e => !email.test(e))) return null;
    const mailKey = env.CONTACT_RESEND_API_KEY ?? "", mailFrom = env.CONTACT_MAIL_FROM ?? "";
    if (!/^re_[A-Za-z0-9_-]+$/.test(mailKey) || !email.test(mailFrom)) return null;
    return { mode, url: pub.url, key, origin: origin.origin, secret, cookie: "__Secure-contact_session", secure: true, allowedEmails, mailKey, mailFrom };
  } catch { return null; }
}
export function contactOriginAllowed(request: Request, config: ContactRuntime) {
  return request.headers.get("origin") === config.origin && request.headers.get("host") === new URL(config.origin).host;
}
export function contactEmailAllowed(email: string, config: ContactRuntime) {
  return config.mode === "local" ? email.endsWith("@example.test") : config.allowedEmails.includes(email);
}
export function contactCookieOptions(config: ContactRuntime, maxAge = 86400) {
  return { httpOnly: true, sameSite: "strict" as const, path: "/api/contact", maxAge, secure: config.secure };
}
