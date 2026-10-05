import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync, spawnSync } from "node:child_process";
import { externalContactConfig } from "../../scripts/lib/contact-external-config.ts";
import { externalContactDelivery } from "../../scripts/lib/contact-external-delivery.ts";
import { contactNotification, type ContactJob } from "../../scripts/lib/contact-notifications.ts";
import { contactWorkerLoop } from "../../scripts/lib/contact-worker-loop.ts";
const env = {
  CONTACT_WORKER_ENV: "staging", CONTACT_SUPABASE_PROJECT_REF: "a".repeat(20),
  CONTACT_SUPABASE_URL: `https://${"a".repeat(20)}.supabase.co`, CONTACT_SUPABASE_SECRET_KEY: "sb_secret_fake",
  CONTACT_SITE_ORIGIN: "https://contact.example.test", CONTACT_REQUESTER_URL: "https://contact.example.test/contact/conversation",
  CONTACT_STAFF_URL: "https://contact.example.test/contact/staff", CONTACT_MAIL_FROM: "contact@example.test",
  CONTACT_RESEND_API_KEY: "re_fake", CONTACT_SLACK_WEBHOOK_URL: "https://hooks.slack.com/services/TFAKE/BFAKE/FAKE",
  CONTACT_DELIVERY_ENABLED: "false",
};
const job: ContactJob = { id: "event-id", thread_id: "thread-id", kind: "staff_reply", lease_token: "lease-secret", recipient: "requester@example.test" };
const config = () => externalContactConfig({ ...env, CONTACT_DELIVERY_ENABLED: "true" });
test("外部配信設定は別環境・別ホスト・秘密値付きリンク・ローカル画面を拒否し値を出さない", () => {
  assert.equal(externalContactConfig(env).enabled, false);
  for (const patch of [
    { CONTACT_WORKER_ENV: "production" }, { CONTACT_SUPABASE_URL: "https://other.supabase.co" },
    { CONTACT_SUPABASE_SECRET_KEY: "sb_publishable_fake" }, { CONTACT_SITE_ORIGIN: "http://127.0.0.1:3102" },
    { CONTACT_REQUESTER_URL: "https://attacker.example/contact" }, { CONTACT_REQUESTER_URL: "https://contact.example.test/contact/local" },
    { CONTACT_REQUESTER_URL: "https://contact.example.test/contact?token=secret" },
    { CONTACT_STAFF_URL: "https://user:secret@contact.example.test/contact/staff" },
    { CONTACT_SLACK_WEBHOOK_URL: "https://hooks.slack.com.attacker.test/services/T/B/SECRET" },
    { CONTACT_SLACK_WEBHOOK_URL: "https://hooks.slack.com/services/T/B/SECRET?extra=secret" },
    { CONTACT_MAIL_FROM: "invalid\nsecret" }, { CONTACT_RESEND_API_KEY: "secret\n" }, { CONTACT_DELIVERY_ENABLED: "yes" },
  ]) assert.throws(() => externalContactConfig({ ...env, ...patch }), error => error instanceof Error && !error.message.includes("secret") && !error.message.includes("SECRET"));
});
test("新着メールは受付URLのみ、再送も同じ冪等キー、Slackは宛先とプレビューを含めない", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const request: typeof fetch = async (url, init) => {
    calls.push({ url: String(url), init: init! });
    return String(url).includes("resend") ? Response.json({ id: "provider-id" }) : new Response("ok");
  };
  const c = config(), deliver = externalContactDelivery(c, request);
  const notice = contactNotification(job, c.links);
  await deliver(job, notice); await deliver(job, notice);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  assert.equal(new Headers(calls[0].init.headers).get("Idempotency-Key"), new Headers(calls[1].init.headers).get("Idempotency-Key"));
  assert.equal(calls[0].init.redirect, "error"); assert.ok(calls[0].init.signal);
  const body = JSON.parse(String(calls[0].init.body));
  assert.deepEqual(body.to, [job.recipient]); assert.ok(body.text.includes(c.links.requester));
  assert.ok(!body.text.includes(job.recipient!)); assert.ok(!body.text.includes(job.lease_token));
  const staffJob = { ...job, kind: "intake" as const };
  await deliver(staffJob, contactNotification(staffJob, c.links));
  const slack = JSON.parse(String(calls[2].init.body));
  assert.equal(slack.unfurl_links, false); assert.equal(slack.unfurl_media, false);
  assert.ok(slack.text.includes(c.links.staff)); assert.ok(!JSON.stringify(slack).includes(job.recipient!));
});
test("無効設定では送信せず、429・壊れた成功応答・通信失敗を成功扱いしない", async () => {
  assert.throws(() => externalContactDelivery(externalContactConfig(env)));
  const c = config();
  for (const response of [() => new Response("secret", { status: 429 }), () => Response.json({}), () => new Response("not-json"), () => { throw new Error("secret API key"); }]) {
    const deliver = externalContactDelivery(c, async () => response());
    await assert.rejects(deliver(job, contactNotification(job, c.links)), { message: "External notification delivery failed" });
  }
  const staff = { ...job, kind: "intake" as const };
  await assert.rejects(externalContactDelivery(c, async () => new Response("invalid_token"))(staff, contactNotification(staff, c.links)));
});
test("定期実行はバッチを重ねず、停止後は新規取得せず、待機中にも停止できる", async () => {
  const controller = new AbortController(), order: string[] = [];
  let count = 0;
  await contactWorkerLoop(async () => { order.push("batch"); if (++count === 2) controller.abort(); }, controller.signal, async () => { order.push("wait"); });
  assert.deepEqual(order, ["batch", "wait", "batch"]);
  const stop = new AbortController();
  await contactWorkerLoop(async () => {}, stop.signal, async () => { stop.abort(); throw new Error("aborted"); });
  await contactWorkerLoop(async () => { assert.fail("must not claim"); }, stop.signal);
});
test("コマンドの既定は通信なしの設定検査、送信は有効化が必要", () => {
  const options = { encoding: "utf8" as const, env: { ...process.env, ...env } };
  assert.match(execFileSync(process.execPath, ["scripts/contact-worker.ts"], options), /接続・送信は行っていません/);
  const disabled = spawnSync(process.execPath, ["scripts/contact-worker.ts", "--send"], options);
  assert.equal(disabled.status, 1); assert.ok(!disabled.stderr.includes(env.CONTACT_SUPABASE_SECRET_KEY));
});
