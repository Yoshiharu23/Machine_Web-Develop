import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
const { admin, publicClient } = localClients();
const ago = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
async function fixture() {
  const id = randomUUID(), email = `${id}@example.test`;
  assert.equal((await admin.from("contact_identities").insert({ id, email, verified_at: ago(48) })).error, null);
  return { id, email, cleanup: async () => {
    await admin.from("contact_threads").delete().eq("identity_id", id);
    await admin.from("contact_challenges").delete().eq("email", email);
    await admin.from("contact_identities").delete().eq("id", id);
  } };
}
async function thread(identity: string, status: string, days: number | null) {
  const id = randomUUID();
  assert.equal((await admin.from("contact_threads").insert({ id, identity_id: identity, request_id: randomUUID(), request_fingerprint: "\\x01", category: "other", nickname: "削除対象の呼び名", status, completed_at: days === null ? null : ago(days * 24) })).error, null);
  const message = await admin.from("contact_messages").insert({ thread_id: id, sender: "requester", body: "削除対象の相談本文" }).select("id").single();
  assert.equal(message.error, null);
  const event = await admin.from("contact_events").insert({ thread_id: id, message_id: message.data!.id, kind: "intake" }).select("id").single();
  assert.equal(event.error, null);
  return { id, message: message.data!.id, event: event.data!.id };
}
async function cleanup(email: string, dry_run: boolean) {
  const result = await admin.rpc("cleanup_contact_data", { dry_run, target_emails: [email] });
  assert.equal(result.error, null);
  return result.data as { threads: number; identities: number; sessions: number; challenges: number };
}
test("180日保持・再開中・最近の再完了・共有本人情報を守り、dry runは削除しない", async () => {
  const f = await fixture();
  try {
    const old = await thread(f.id, "completed", 180);
    const recent = await thread(f.id, "completed", 179);
    const reopened = await thread(f.id, "in_progress", null);
    assert.equal((await admin.from("contact_receipts").insert({ message_id: old.message, reader_type: "staff", reader_id: randomUUID() })).error, null);
    const preview = await cleanup(f.email, true);
    assert.equal(preview.threads, 1); assert.equal(preview.identities, 0);
    assert.equal((await admin.from("contact_threads").select("id").eq("id", old.id)).data?.length, 1);
    assert.equal((await cleanup(f.email, false)).threads, 1);
    assert.equal((await admin.from("contact_messages").select("id").eq("id", old.message)).data?.length, 0);
    assert.equal((await admin.from("contact_events").select("id").eq("id", old.event)).data?.length, 0);
    assert.equal((await admin.from("contact_receipts").select("message_id").eq("message_id", old.message)).data?.length, 0);
    assert.equal((await admin.from("contact_threads").select("id").in("id", [recent.id, reopened.id])).data?.length, 2);
    assert.equal((await cleanup(f.email, false)).threads, 0);
    assert.equal((await publicClient().rpc("cleanup_contact_data", {})).error?.code, "42501");
  } finally { await f.cleanup(); }
});
test("配送中は保留、認証期限と累積制限を守り、参照がなくなってからメールを削除", async () => {
  const f = await fixture();
  try {
    const old = await thread(f.id, "completed", 181);
    await admin.from("contact_events").update({ lease_token: randomUUID(), lease_until: ago(-1) }).eq("id", old.event);
    assert.equal((await cleanup(f.email, false)).threads, 0);
    await admin.from("contact_events").update({ lease_until: ago(1) }).eq("id", old.event);
    const expired = randomUUID(), active = randomUUID();
    assert.equal((await admin.from("contact_sessions").insert([{ digest: expired, identity_id: f.id, expires_at: ago(1) }, { digest: active, identity_id: f.id, expires_at: ago(-1) }])).error, null);
    assert.equal((await admin.from("contact_challenges").insert({ email: f.email, challenge_id: randomUUID(), expires_at: ago(0.1), last_sent_at: ago(0.2), window_start: ago(0.5), failures: 20 })).error, null);
    const first = await cleanup(f.email, false);
    assert.equal(first.threads, 1); assert.equal(first.sessions, 1); assert.equal(first.challenges, 0); assert.equal(first.identities, 0);
    await admin.from("contact_sessions").update({ expires_at: ago(1) }).eq("digest", active);
    assert.equal((await cleanup(f.email, false)).identities, 0); // 有効な累積制限を保持
    await admin.from("contact_challenges").update({ window_start: ago(2) }).eq("email", f.email);
    const last = await cleanup(f.email, false);
    assert.equal(last.challenges, 1); assert.equal(last.identities, 1);
    assert.equal((await admin.from("contact_identities").select("id").eq("id", f.id)).data?.length, 0);
    assert.equal((await cleanup(f.email, false)).identities, 0);
  } finally { await f.cleanup(); }
});

test("案件作成前の本人確認と、有効なコードを残す", async () => {
  const f = await fixture();
  try {
    await admin.from("contact_identities").update({ verified_at: ago(0) }).eq("id", f.id);
    assert.equal((await cleanup(f.email, false)).identities, 0);
    await admin.from("contact_identities").update({ verified_at: ago(48) }).eq("id", f.id);
    assert.equal((await admin.from("contact_challenges").insert({ email: f.email, challenge_id: randomUUID(), expires_at: ago(-1), last_sent_at: ago(2), window_start: ago(2) })).error, null);
    assert.equal((await cleanup(f.email, false)).challenges, 0);
    assert.equal((await cleanup(f.email, false)).identities, 0);
  } finally { await f.cleanup(); }
});
