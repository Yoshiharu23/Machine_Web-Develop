import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import { contactHealth } from "../../scripts/lib/contact-health.ts";
const { admin, publicClient } = localClients();
test("通知監視は失敗・滞留を集計し、配送状態を変更せず一般利用者へ公開しない", async () => {
  const owner = randomUUID();
  try {
    assert.equal((await admin.from("contact_identities").insert({ id: owner, email: `${owner}@example.test`, verified_at: new Date().toISOString() })).error, null);
    const created = await admin.rpc("create_contact_intake", { verified_identity: owner, submission_id: randomUUID(), selected_category: "other", display_nickname: "", message_body: "監視の架空データ" });
    assert.equal(created.error, null);
    const old = new Date(Date.now() - 16 * 60000).toISOString();
    assert.equal((await admin.from("contact_events").update({ state: "failed", attempts: 5, created_at: old, lease_until: old }).eq("thread_id", created.data!)).error, null);
    const before = await admin.from("contact_events").select("*").eq("thread_id", created.data!);
    const result = await admin.rpc("contact_notification_health"); assert.equal(result.error, null);
    const health = contactHealth(result.data);
    assert.equal(health.attention, true);
    assert.ok(health.counts.exhausted >= 1 && health.counts.stalled >= 1 && health.counts.expired_leases >= 1);
    assert.deepEqual((await admin.from("contact_events").select("*").eq("thread_id", created.data!)).data, before.data);
    const client = publicClient();
    assert.equal((await client.rpc("contact_notification_health")).error?.code, "42501");
    assert.equal((await client.auth.signInWithPassword({ email: "operator@example.test", password: readFixturePassword() })).error, null);
    assert.equal((await client.rpc("contact_notification_health")).error?.code, "42501");
  } finally {
    await admin.from("contact_threads").delete().eq("identity_id", owner);
    await admin.from("contact_identities").delete().eq("id", owner);
  }
});
