import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac, randomUUID } from "node:crypto";
import { boundedBody, claimCode, claimDigest, validSlackSignature } from "../../src/features/contact-slack/security.ts";
import { validateSlackContact } from "../../src/features/contact-slack/validation.ts";
import { slackContactDelivery, type SlackContactJob } from "../../scripts/lib/slack-contact-delivery.ts";
import { slackContactConfig, type SlackContactConfig } from "../../src/features/contact-slack/config.ts";
const config: SlackContactConfig = { dbUrl: "", dbKey: "", origin: "", inviteUrl: "", team: "TTEST00001", app: "ATEST00001", signingSecret: "a".repeat(32), claimSecret: "b".repeat(64), botToken: "xoxb-test", staff: ["USTAFF001"], local: true };
const job: SlackContactJob = { id: randomUUID(), nickname: "架空", body: "<!everyone> 架空の相談", slack_user_id: "UTEST0001", channel_id: null, lease_token: randomUUID(), state: "queued" };
function fake(options: { unsafe?: boolean; stranger?: boolean; wrongTeam?: boolean; nameTaken?: boolean; archived?: boolean } = {}) {
  const calls: { method: string; data: Record<string, unknown> }[] = [];
  let members = ["UBOT00001", ...(options.stranger ? ["UOTHER001"] : [])];
  const channel = { id: "CTEST0001", name: `contact-${job.id}`, creator: "UBOT00001", is_private: !options.unsafe, is_archived: options.archived };
  const request: typeof fetch = async (url, init) => {
    const method = String(url).split("/").at(-1)!; const data = JSON.parse(String(init?.body)); calls.push({ method, data });
    let result: object = {};
    switch (method) {
      case "auth.test": result = { team_id: options.wrongTeam ? "TOTHER001" : config.team, user_id: "UBOT00001" }; break;
      case "users.info": result = { user: { id: data.user, team_id: config.team } }; break;
      case "conversations.create": if (options.nameTaken) return Response.json({ ok: false, error: "name_taken" }); result = { channel }; break;
      case "conversations.list": result = { channels: [channel] }; break;
      case "conversations.info": result = { channel }; break;
      case "conversations.members": result = { members }; break;
      case "conversations.invite": members = [...members, ...data.users.split(",")]; break;
      case "chat.postMessage": case "conversations.archive": break;
      default: throw new Error(`Unexpected ${method}`);
    }
    return Response.json({ ok: true, ...result });
  };
  return { request, calls };
}
test("Slack署名は本文の変更・期限切れ・未来・不正形式を拒否", () => {
  const raw = "command=%2Fsoudan&text=abc", ts = "1800000000", now = Number(ts) * 1000;
  const sig = `v0=${createHmac("sha256", config.signingSecret).update(`v0:${ts}:${raw}`).digest("hex")}`;
  assert.equal(validSlackSignature(raw, ts, sig, config.signingSecret, now), true);
  for (const [body, stamp, signature, time] of [[raw + "x", ts, sig, now], [raw, ts, sig, now + 301000], [raw, ts, sig, now - 301000], [raw, ts, "v0=x", now]] as const) assert.equal(validSlackSignature(body, stamp, signature, config.signingSecret, time), false);
  assert.equal(claimCode(job.id, config.claimSecret), claimCode(job.id, config.claimSecret));
  assert.equal(claimDigest(claimCode(job.id, config.claimSecret)).length, 64);
});
test("受付は同意・長さ・空白・bot入力を検証", async () => {
  const p = { request_id: randomUUID(), nickname: "", body: "相談", consent: true };
  assert.ok(validateSlackContact(p));
  for (const change of [{ consent: false }, { body: " " }, { body: "😀".repeat(3001) }, { website: "spam" }, { request_id: "not-uuid" }]) assert.equal(validateSlackContact({ ...p, ...change }), null);
  await assert.rejects(boundedBody(new Request("https://example.test", { method: "POST", body: "abcd" }), 3));
  assert.equal(slackContactConfig({ CONTACT_SLACK_ENABLED: "1", NEXT_PUBLIC_APP_ENV: "production" }), null);
});
test("専用チャンネルに本人と担当者だけを追加し、相談文をメンションとして扱わない", async () => {
  const f = fake(); const checkpoints: (string | null)[] = [];
  assert.equal(await slackContactDelivery(config, f.request)(job, async c => { checkpoints.push(c); }), "CTEST0001");
  assert.deepEqual(checkpoints, [null, "CTEST0001", "CTEST0001"]);
  assert.equal(f.calls.find(c => c.method === "conversations.create")!.data.is_private, true);
  assert.equal(f.calls.find(c => c.method === "conversations.invite")!.data.users, "UTEST0001,USTAFF001");
  const blocks = f.calls.find(c => c.method === "chat.postMessage")!.data.blocks as { text: { type: string; text: string } }[];
  assert.equal(blocks.at(-1)!.text.type, "plain_text"); assert.equal(blocks.at(-1)!.text.text, job.body);
});
for (const option of [{ unsafe: true }, { stranger: true }, { wrongTeam: true }]) test(`異なる組織・公開・第三者混入なら招待と投稿を停止 ${JSON.stringify(option)}`, async () => {
  const f = fake(option); await assert.rejects(slackContactDelivery(config, f.request)(job, async () => {}));
  assert.equal(f.calls.some(c => ["conversations.invite", "chat.postMessage"].includes(c.method)), false);
});
test("作成応答を失った場合は同名チャンネルを検証して再開", async () => {
  const f = fake({ nameTaken: true }); assert.equal(await slackContactDelivery(config, f.request)(job, async () => {}), "CTEST0001");
  assert.equal(f.calls.filter(c => c.method === "conversations.create").length, 1);
});
test("担当者による終了だけを受け付け、アーカイブ済みなら再操作しない", async () => {
  for (const archived of [false, true]) {
    const f = fake({ archived }); await slackContactDelivery(config, f.request)({ ...job, state: "closing", channel_id: "CTEST0001", closed_by: "USTAFF001" }, async () => {});
    assert.equal(f.calls.filter(c => c.method === "conversations.archive").length, archived ? 0 : 1);
  }
  const f = fake(); await assert.rejects(slackContactDelivery(config, f.request)({ ...job, state: "closing", channel_id: "CTEST0001", closed_by: job.slack_user_id }, async () => {}));
  assert.equal(f.calls.some(c => c.method === "conversations.archive"), false);
});
