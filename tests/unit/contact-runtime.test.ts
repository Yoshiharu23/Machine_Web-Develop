import assert from "node:assert/strict";
import { test } from "node:test";
import { contactRuntime, contactOriginAllowed, contactEmailAllowed, contactCookieOptions } from "../../src/features/contact/runtime-config.ts";
import { sendContactCode } from "../../src/features/contact/send-code.ts";
const env = {
  NODE_ENV: "production", NEXT_PUBLIC_APP_ENV: "staging", CONTACT_STAGING_ENABLED: "1",
  NEXT_PUBLIC_SUPABASE_PROJECT_REF: "a".repeat(20), NEXT_PUBLIC_SUPABASE_URL: `https://${"a".repeat(20)}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fake", CONTACT_STAGING_SECRET_KEY: "sb_secret_fake",
  APP_ORIGIN: "https://staging.example.test", CONTACT_CODE_SECRET: "a".repeat(64),
  CONTACT_STAGING_ALLOWED_EMAILS: " Tester@example.test,second@example.test ", CONTACT_RESEND_API_KEY: "re_fake", CONTACT_MAIL_FROM: "contact@example.test",
};
test("共有問い合わせは明示有効化・検証DB・許可参加者・メール設定が揃った場合だけ開く", () => {
  const c = contactRuntime(env, "staging"); assert.ok(c);
  assert.equal(contactEmailAllowed("tester@example.test", c), true);
  assert.equal(contactEmailAllowed("stranger@example.test", c), false);
  assert.equal(contactRuntime(env, "local"), null);
  for (const patch of [
    { CONTACT_STAGING_ENABLED: undefined }, { NEXT_PUBLIC_APP_ENV: "production" },
    { NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" }, { CONTACT_STAGING_SECRET_KEY: "sb_publishable_fake" },
    { APP_ORIGIN: "http://staging.example.test" }, { APP_ORIGIN: "https://staging.example.test/path" },
    { CONTACT_CODE_SECRET: "short" }, { CONTACT_STAGING_ALLOWED_EMAILS: "" },
    { CONTACT_STAGING_ALLOWED_EMAILS: "*" }, { CONTACT_RESEND_API_KEY: "" }, { CONTACT_MAIL_FROM: "invalid" },
  ]) assert.equal(contactRuntime({ ...env, ...patch }, "staging"), null);
  assert.equal(contactRuntime({ ...env, CONTACT_STAGING_ALLOWED_EMAILS: "second@example.test" }, "staging")!.allowedEmails.includes("tester@example.test"), false);
});
test("OriginとHostを両方照合し、共有検証のCookieはSecure・HttpOnly・Strict", () => {
  const c = contactRuntime(env, "staging")!;
  const request = (origin: string, host: string) => new Request("http://internal/contact", { headers: { origin, host, "x-forwarded-host": "staging.example.test" } });
  assert.equal(contactOriginAllowed(request(env.APP_ORIGIN, "staging.example.test"), c), true);
  assert.equal(contactOriginAllowed(request("https://attacker.example", "staging.example.test"), c), false);
  assert.equal(contactOriginAllowed(request(env.APP_ORIGIN, "attacker.example"), c), false);
  assert.deepEqual(contactCookieOptions(c), { secure: true, httpOnly: true, sameSite: "strict", path: "/api/contact", maxAge: 86400 });
  assert.equal(contactCookieOptions(c, 0).secure, true);
  assert.equal(c.cookie, "__Secure-contact_session");
});
test("確認コードを許可宛先にだけ送信し、認証キーや失敗応答を表示しない", async () => {
  const c = contactRuntime(env, "staging")!;
  let sent = 0;
  const request: typeof fetch = async (url, init) => {
    sent++;
    assert.equal(url, "https://api.resend.com/emails"); assert.equal(init?.redirect, "error");
    const body = JSON.parse(String(init?.body)); assert.deepEqual(body.to, ["tester@example.test"]);
    assert.ok(body.text.includes("123456")); assert.ok(!body.text.includes(c.secret));
    assert.equal(new Headers(init?.headers).get("Idempotency-Key"), "contact-code/challenge");
    return Response.json({ id: "sent-id" });
  };
  await sendContactCode(c, "tester@example.test", "123456", "challenge", request);
  await assert.rejects(sendContactCode(c, "stranger@example.test", "123456", "challenge", request));
  assert.equal(sent, 1);
  for (const response of [() => new Response("secret", { status: 500 }), () => Response.json({}), () => { throw new Error("secret token"); }]) {
    await assert.rejects(sendContactCode(c, "tester@example.test", "123456", "challenge", async () => response()), { message: "Mail unavailable" });
  }
});
