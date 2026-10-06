import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
const { admin, publicClient } = localClients();

async function identity(verifiedAt = new Date().toISOString()) {
  const id = randomUUID();
  const result = await admin.from("contact_identities").insert({ id, email: `${id}@example.test`, verified_at: verifiedAt });
  assert.equal(result.error, null);
  return id;
}
const args = (id: string) => ({ verified_identity: id, submission_id: randomUUID(), selected_category: "membership", display_nickname: "", message_body: "架空の相談" });
async function cleanup(id: string) {
  assert.equal((await admin.from("contact_threads").delete().eq("identity_id", id)).error, null);
  assert.equal((await admin.from("contact_identities").delete().eq("id", id)).error, null);
}
async function login(email: string) {
  const client = publicClient();
  const result = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
  assert.equal(result.error, null);
  return { client, id: result.data.user!.id };
}

test("本人確認済み受付は会話・イベントと原子的に保存、同時再試行でも一件", async () => {
  const id = await identity();
  try {
    const input = args(id);
    const results = await Promise.all([admin.rpc("create_contact_intake", input), admin.rpc("create_contact_intake", input)]);
    for (const result of results) assert.equal(result.error, null);
    assert.equal(results[0].data, results[1].data);
    const threadId = results[0].data!;
    assert.equal((await admin.from("contact_messages").select("id").eq("thread_id", threadId)).data?.length, 1);
    const events = await admin.from("contact_events").select("*").eq("thread_id", threadId);
    assert.equal(events.data?.length, 1);
    assert.equal(events.data?.[0].state, "pending");
    assert.equal((await admin.rpc("create_contact_intake", { ...input, message_body: "別の内容" })).error?.code, "22023");
    assert.equal((await admin.rpc("create_contact_intake", args(id))).error?.code, "P0001");
    assert.equal((await admin.from("contact_threads").select("id").eq("identity_id", id)).data?.length, 1);
  } finally { await cleanup(id); }
});

test("未確認・期限切れ・未来の確認と入力上限をDBでも拒否する", async () => {
  assert.equal((await admin.rpc("create_contact_intake", args(randomUUID()))).error?.code, "42501");
  for (const offset of [-11 * 60_000, 60_000]) {
    const id = await identity(new Date(Date.now() + offset).toISOString());
    try { assert.equal((await admin.rpc("create_contact_intake", args(id))).error?.code, "42501"); }
    finally { await cleanup(id); }
  }
  const id = await identity();
  try {
    for (const change of [{ message_body: "😀".repeat(3001) }, { message_body: " \n\t" }, { selected_category: "unknown" }, { display_nickname: "あ".repeat(81) }]) {
      assert.equal((await admin.rpc("create_contact_intake", { ...args(id), ...change })).error?.code, "22023");
    }
    assert.equal((await admin.from("contact_threads").select("id").eq("identity_id", id)).data?.length, 0);
    assert.equal((await admin.rpc("create_contact_intake", { ...args(id), message_body: "😀".repeat(3000) })).error, null);
  } finally { await cleanup(id); }
});

test("公開・一般会員・運用責任者は閲覧/受付偽造不可。指定担当も停止・回収で直ちに拒否", async () => {
  const id = await identity();
  const member = await login("member@example.test");
  const lead = await login("lead@example.test");
  const suspended = await login("suspended@example.test");
  try {
    const created = await admin.rpc("create_contact_intake", args(id));
    assert.equal(created.error, null);
    const threadId = created.data!;
    for (const client of [publicClient(), member.client, lead.client]) {
      assert.equal((await client.rpc("create_contact_intake", args(id))).error?.code, "42501");
      assert.equal((await client.from("contact_identities").select("*")).error?.code, "42501");
      assert.equal((await client.from("contact_staff").insert({ member_id: member.id })).error?.code, "42501");
      assert.equal((await client.from("contact_events").select("*")).error?.code, "42501");
      const rows = await client.from("contact_threads").select("id").eq("id", threadId);
      assert.ok(rows.error?.code === "42501" || rows.data?.length === 0);
      const messages = await client.from("contact_messages").select("id").eq("thread_id", threadId);
      assert.ok(messages.error?.code === "42501" || messages.data?.length === 0);
    }
    assert.equal((await admin.from("contact_staff").insert([{ member_id: member.id }, { member_id: suspended.id }])).error, null);
    assert.equal((await member.client.from("contact_threads").select("id").eq("id", threadId)).data?.length, 1);
    assert.equal((await member.client.from("contact_messages").select("id").eq("thread_id", threadId)).data?.length, 1);
    assert.equal((await suspended.client.from("contact_threads").select("id").eq("id", threadId)).data?.length, 0);
    assert.equal((await member.client.from("contact_threads").update({ status: "completed" }).eq("id", threadId)).error?.code, "42501");
    assert.equal((await admin.from("members").update({ status: "suspended" }).eq("id", member.id)).error, null);
    assert.equal((await member.client.from("contact_threads").select("id").eq("id", threadId)).data?.length, 0);
    assert.equal((await admin.from("members").update({ status: "active" }).eq("id", member.id)).error, null);
    assert.equal((await admin.from("contact_staff").delete().eq("member_id", member.id)).error, null);
    assert.equal((await member.client.from("contact_threads").select("id").eq("id", threadId)).data?.length, 0);
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", member.id);
    await admin.from("contact_staff").delete().in("member_id", [member.id, suspended.id]);
    await cleanup(id);
  }
});
