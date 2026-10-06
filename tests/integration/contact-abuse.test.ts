import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
const { admin, publicClient } = localClients();
test("全案件・複数セッションの投稿上限は同時送信でも守り、再送・閲覧・期限経過を許可", async () => {
  const owner = randomUUID(), other = randomUUID();
  const sessions = [randomUUID(), randomUUID()].map(s => createHash("sha256").update(s).digest("hex"));
  const old = new Date(Date.now() - 10000).toISOString();
  try {
    assert.equal((await admin.from("contact_identities").insert([owner, other].map(id => ({ id, email: `${id}@example.test`, verified_at: new Date().toISOString() })))).error, null);
    assert.equal((await admin.from("contact_sessions").insert(sessions.map(digest => ({ digest, identity_id: owner })))).error, null);
    const create = async (identity: string, request = randomUUID()) => admin.rpc("create_contact_intake", { verified_identity: identity, submission_id: request, selected_category: "other", display_nickname: "", message_body: "架空の相談" });
    const request = randomUUID(), first = await create(owner, request); assert.equal(first.error, null);
    // 既存の一分制限を待たず、二つ目の案件は架空レコードとして用意する。
    const second = randomUUID();
    assert.equal((await admin.from("contact_threads").insert({ id: second, identity_id: owner, request_id: randomUUID(), request_fingerprint: "\\x00", category: "other" })).error, null);
    assert.equal((await admin.from("contact_messages").update({ created_at: old }).eq("thread_id", first.data!)).error, null);
    assert.equal((await admin.from("contact_messages").insert(Array.from({ length: 48 }, () => ({ thread_id: second, sender: "requester", body: "架空の履歴", created_at: old })))).error, null);
    const commands = [first.data!, second].map(id => ({ id, request_id: randomUUID(), body: "追加の相談" }));
    const reply = async (index: number, payload = commands[index]) => {
      const result = await admin.rpc("contact_session_action", { session_digest: sessions[index], operation: "reply", payload });
      assert.equal(result.error, null); return result.data as { id?: string; error?: string };
    };
    const pair = await Promise.all([reply(0), reply(1)]);
    assert.equal(pair.filter(r => r.id).length, 1); assert.equal(pair.filter(r => r.error === "rate_limited").length, 1);
    const winner = pair[0].id ? 0 : 1;
    assert.deepEqual(await reply(winner), pair[winner]);
    assert.equal((await reply(winner, { ...commands[winner], body: "書き換え" })).error, "conflict");
    assert.equal((await create(owner)).error?.code, "P0001");
    assert.equal((await create(owner, request)).data, first.data);
    assert.equal((await create(other)).error, null);
    const read = await admin.rpc("contact_session_action", { session_digest: sessions[0], operation: "read", payload: { id: first.data } });
    assert.equal((read.data as { error?: string }).error, undefined);
    assert.equal((await admin.from("contact_messages").update({ created_at: new Date(Date.now() - 3601000).toISOString() }).in("thread_id", [first.data!, second])).error, null);
    assert.ok((await reply(winner, { ...commands[winner], request_id: randomUUID() })).id);
    assert.equal((await publicClient().rpc("contact_session_action", { session_digest: sessions[0], operation: "reply", payload: commands[0] })).error?.code, "42501");
  } finally {
    await admin.from("contact_threads").delete().in("identity_id", [owner, other]);
    await admin.from("contact_identities").delete().in("id", [owner, other]);
  }
});
