import type { ContactRuntime } from "./runtime-config.ts";
import { contactEmailAllowed } from "./runtime-config.ts";
export async function sendContactCode(config: ContactRuntime, email: string, code: string, challenge: string, request: typeof fetch = fetch) {
  if (!contactEmailAllowed(email, config) || !/^\d{6}$/.test(code)) throw new Error("Mail unavailable");
  const local = config.mode === "local";
  try {
    const response = await request(local ? "http://127.0.0.1:54324/api/v1/send" : "https://api.resend.com/emails", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: local ? { "Content-Type": "application/json" } : { "Content-Type": "application/json", Authorization: `Bearer ${config.mailKey}`, "Idempotency-Key": `contact-code/${challenge}` },
      body: JSON.stringify(local ? { From: { Email: config.mailFrom, Name: "Contact development" }, To: [{ Email: email }], Subject: "Contact verification code", Text: `Verification code: ${code}\nExpires in 10 minutes. Local testing only.` }
        : { from: config.mailFrom, to: [email], subject: "お問い合わせの確認コード", text: `確認コード：${code}\n有効期限は10分です。このコードを問い合わせ画面に入力してください。\n心当たりがない場合は、このメールを破棄してください。` }),
    });
    if (!response.ok) throw new Error();
    if (!local) { const result = await response.json(); if (typeof result.id !== "string" || !result.id) throw new Error(); }
  } catch { throw new Error("Mail unavailable"); }
}
