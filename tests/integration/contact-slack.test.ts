import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { claimDigest } from "../../src/features/contact-slack/security.ts";
const { admin, publicClient } = localClients();
test("Slack受付の同時再送・本人紐付け・排他処理・終了と一般公開禁止", async () => {
  const nonce = randomUUID(), hash = claimDigest(nonce), channel = "C" + randomUUID().replaceAll("-", "").toUpperCase();
  const payload = { nonce, claim_hash: hash, display_name: "架空", message_body: "架空のSlack相談" };
  try {
    const pair = await Promise.all([admin.rpc("submit_slack_contact", payload), admin.rpc("submit_slack_contact", payload)]);
    assert.equal(pair[0].error, null); assert.deepEqual(pair[0].data, pair[1].data);
    const id = (pair[0].data as { id: string }).id; assert.ok(id);
    assert.equal(((await admin.rpc("submit_slack_contact", { ...payload, message_body: "変更" })).data as { error: string }).error, "conflict");
    assert.equal((await publicClient().from("slack_contact_requests").select("*")).error?.code, "42501");
    assert.equal((await publicClient().rpc("submit_slack_contact", payload)).error?.code, "42501");
    const users = ["U" + randomUUID().replaceAll("-", "").toUpperCase(), "U" + randomUUID().replaceAll("-", "").toUpperCase()];
    const claims = await Promise.all(users.map(slack_user => admin.rpc("claim_slack_contact", { claim_hash: hash, slack_user })));
    assert.ok(claims.every(r => !r.error));
    assert.equal(claims.filter(r => (r.data as { state?: string }).state === "queued").length, 1);
    assert.equal(claims.filter(r => (r.data as { error?: string }).error === "claimed").length, 1);
    const winner = users[claims.findIndex(r => (r.data as { state?: string }).state === "queued")];
    const leases = await Promise.all([admin.rpc("lease_slack_contact"), admin.rpc("lease_slack_contact")]);
    const leased = leases.find(r => r.data)?.data as { id: string; lease_token: string };
    assert.equal(leased.id, id); assert.equal(leases.filter(r => r.data).length, 1);
    const checkpoint = { target: id, lease: leased.lease_token, channel };
    assert.equal((await admin.rpc("checkpoint_slack_contact", { ...checkpoint, lease: randomUUID() })).data, false);
    assert.equal((await admin.rpc("checkpoint_slack_contact", checkpoint)).data, true);
    assert.equal((await admin.rpc("checkpoint_slack_contact", { ...checkpoint, channel: "COTHER001" })).data, false);
    assert.equal((await admin.rpc("finish_slack_contact", { ...checkpoint, success: true })).data, true);
    assert.equal((await admin.rpc("finish_slack_contact", { ...checkpoint, success: true })).data, false);
    assert.deepEqual((await admin.rpc("claim_slack_contact", { claim_hash: hash, slack_user: winner })).data, { state: "ready", channel_id: channel });
    assert.equal((await admin.rpc("close_slack_contact", { channel, actor: winner })).data, false);
    assert.equal((await admin.rpc("close_slack_contact", { channel, actor: "USTAFF001" })).data, true);
    const close = (await admin.rpc("lease_slack_contact")).data as { lease_token: string; state: string };
    assert.equal(close.state, "closing");
    assert.equal((await admin.rpc("finish_slack_contact", { ...checkpoint, lease: close.lease_token, success: true })).data, true);
    const row = await admin.from("slack_contact_requests").select("state,closed_at").eq("id", id).single();
    assert.equal(row.data?.state, "closed"); assert.ok(row.data?.closed_at);
  } finally { await admin.from("slack_contact_requests").delete().eq("request_id", nonce); }
});
test("期限切れを拒否し、受付上限を同時送信でも超えない", async () => {
  const nonces = Array.from({ length: 23 }, () => randomUUID());
  const send = (nonce: string) => admin.rpc("submit_slack_contact", { nonce, claim_hash: claimDigest(nonce), display_name: "", message_body: "架空の上限確認" });
  try {
    const seeded = await admin.from("slack_contact_requests").insert(nonces.slice(0, 19).map(request_id => ({ request_id, claim_digest: claimDigest(request_id), fingerprint: "test", nickname: "", body: "架空データ" })));
    assert.equal(seeded.error, null);
    const results = await Promise.all(nonces.slice(19, 22).map(send));
    assert.ok(results.every(r => !r.error));
    assert.equal(results.filter(r => (r.data as { id?: string }).id).length, 1);
    assert.equal(results.filter(r => (r.data as { error?: string }).error === "rate_limited").length, 2);
    const winner = nonces[19 + results.findIndex(r => (r.data as { id?: string }).id)];
    assert.ok(((await send(winner)).data as { id?: string }).id);
    assert.equal((await admin.from("slack_contact_requests").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("request_id", winner)).error, null);
    assert.equal(((await admin.rpc("claim_slack_contact", { claim_hash: claimDigest(winner), slack_user: "UEXPIRED1" })).data as { error: string }).error, "expired");
  } finally { await admin.from("slack_contact_requests").delete().in("request_id", nonces); }
});
