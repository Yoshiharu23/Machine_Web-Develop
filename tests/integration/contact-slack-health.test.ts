import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { slackContactHealth } from "../../scripts/lib/slack-contact-health.ts";
import { claimDigest } from "../../src/features/contact-slack/security.ts";
const { admin, publicClient } = localClients();
test("滞留診断は件数だけを読み、処理中の最終試行を誤検知しない", async () => {
  const nonces = Array.from({ length: 4 }, () => randomUUID());
  const now = Date.now(), old = new Date(now - 20 * 60000).toISOString();
  try {
    const before = await slackContactHealth(admin, now);
    const inserted = await admin.from("slack_contact_requests").insert(nonces.map((request_id, i) => ({ request_id, claim_digest: claimDigest(request_id), fingerprint: "fake", nickname: "", body: "架空の監視データ", state: i === 3 ? "waiting" : "queued", attempts: i < 2 ? 5 : 0, next_attempt_at: old, expires_at: old, ...(i === 1 ? { lease_until: new Date(now + 60000).toISOString() } : {}) })));
    assert.equal(inserted.error, null);
    const rows = await admin.from("slack_contact_requests").select("*").in("request_id", nonces);
    const health = await slackContactHealth(admin, now);
    assert.deepEqual(health, { pending: before.pending + 3, exhausted: before.exhausted + 1, stalled: before.stalled + 2, expiredUnclaimed: before.expiredUnclaimed + 1, needsAttention: true });
    assert.deepEqual((await admin.from("slack_contact_requests").select("*").in("request_id", nonces)).data, rows.data);
    await assert.rejects(slackContactHealth(publicClient(), now));
  } finally { await admin.from("slack_contact_requests").delete().in("request_id", nonces); }
});
