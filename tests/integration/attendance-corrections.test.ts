import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";

test("出席訂正：本人取消・遅延再送・競合・終了境界・運用権限・監査", async () => {
  const { admin, publicClient } = localClients();
  async function login(email: string) {
    const client = publicClient(); const result = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
    assert.equal(result.error, null); return { client, id: result.data.user!.id };
  }
  const member = await login("member@example.test"), lead = await login("lead@example.test"), operator = await login("operator@example.test"), multi = await login("multi@example.test");
  const target = randomUUID(), own = randomUUID(), now = Date.now();
  const start = new Date(now - 7200000).toISOString(), end = new Date(now + 3600000).toISOString();
  const inserted = await admin.from("activities").insert([
    { id: target, title: "出席訂正検証", description: "架空", location: "", department_id: "finance", starts_at: start, ends_at: end, cancelled: false, created_by: lead.id },
    { id: own, title: "担当部門の訂正検証", description: "架空", location: "", department_id: "app-development", starts_at: start, ends_at: new Date(now - 1000).toISOString(), cancelled: false, created_by: lead.id },
  ]); assert.equal(inserted.error, null);
  const request = { request_id: randomUUID(), target, subject: member.id, expected_revision: 0, operation: "attend" as const };
  const change = (operation: "cancel" | "correct", revision: number, extra = {}) => ({ ...request, request_id: randomUUID(), operation, expected_revision: revision, ...extra });
  try {
    assert.equal((await publicClient().rpc("change_attendance", request)).error?.code, "42501");
    assert.equal((await member.client.rpc("record_attendance", { target })).error?.code, "42501");
    assert.equal((await member.client.rpc("change_attendance", { ...request, subject: lead.id })).error?.code, "42501");
    const attempt = await member.client.rpc("change_attendance", request); assert.equal(attempt.error, null); assert.equal(attempt.data?.revision, 1);
    const cancel = change("cancel", 1);
    const cancelled = await Promise.all([member.client.rpc("change_attendance", cancel), member.client.rpc("change_attendance", cancel)]);
    for (const r of cancelled) { assert.equal(r.error, null); assert.equal(r.data?.attended_at, null); assert.equal(r.data?.revision, 2); }
    assert.equal((await member.client.rpc("change_attendance", request)).error, null); // 古い成功応答のみ返す。
    assert.equal((await admin.from("activity_attendance").select("*").eq("activity_id", target)).data?.length, 0);
    assert.equal((await member.client.rpc("change_attendance", { ...cancel, reason: "変更された送信" })).error?.code, "22023");
    assert.equal((await member.client.rpc("change_attendance", change("cancel", 1))).error?.code, "40001");
    const reattend = { ...request, request_id: randomUUID(), expected_revision: 2 };
    const races = await Promise.all([member.client.rpc("change_attendance", reattend), member.client.rpc("change_attendance", { ...reattend, request_id: randomUUID() })]);
    assert.equal(races.filter((r) => !r.error).length, 1); assert.equal(races.filter((r) => r.error?.code === "40001").length, 1);
    assert.equal((await member.client.rpc("change_attendance", cancel)).data?.revision, 2);
    assert.equal((await admin.from("activity_attendance").select("*").eq("activity_id", target)).data?.length, 1); // 古い取消の再送は新しい出席を消さない。
    assert.equal((await member.client.rpc("change_attendance", change("cancel", 2))).error?.code, "40001");
    assert.equal((await lead.client.rpc("change_attendance", change("correct", 3, { reason: "終了前の訂正" }))).error?.code, "22023");
    assert.equal((await member.client.rpc("attendance_states", { target, manage: true })).error?.code, "42501");
    assert.equal((await operator.client.rpc("attendance_states", { target, manage: true })).error?.code, "42501");
    // 終了時刻を現在以前へ移し、同じセッションでも本人取消が閉じることを確認。
    const pastEnd = new Date(Date.now() - 60000).toISOString();
    assert.equal((await admin.from("activities").update({ ends_at: pastEnd }).eq("id", target)).error, null);
    assert.equal((await member.client.rpc("change_attendance", change("cancel", 3))).error?.code, "22023");
    const correction = change("correct", 3, { reason: "本人から誤操作の申告" });
    assert.equal((await member.client.rpc("change_attendance", correction)).error?.code, "42501");
    assert.equal((await operator.client.rpc("change_attendance", correction)).error?.code, "42501");
    assert.equal((await lead.client.rpc("change_attendance", { ...correction, reason: " " })).error?.code, "22023");
    assert.equal((await lead.client.rpc("change_attendance", correction)).error, null);
    assert.equal((await lead.client.rpc("change_attendance", correction)).data?.revision, 4);
    const add = change("correct", 4, { reason: "出席の確認による追加", corrected_at: start });
    assert.equal((await lead.client.rpc("change_attendance", { ...add, corrected_at: pastEnd })).error?.code, "22023");
    assert.equal((await lead.client.rpc("change_attendance", { ...add, corrected_at: "infinity" })).error?.code, "22023");
    assert.equal((await lead.client.rpc("change_attendance", add)).error, null); // 開始時刻を含む。
    const newTime = new Date(now - 3600000).toISOString();
    assert.equal((await lead.client.rpc("change_attendance", change("correct", 5, { reason: "時刻の訂正", corrected_at: newTime }))).error, null);
    assert.equal(Date.parse((await member.client.rpc("my_attendance_states", { targets: [target] })).data![0].attended_at!), Date.parse(newTime));
    const history = await member.client.from("attendance_audit").select("*").eq("activity_id", target).order("revision");
    assert.equal(history.error, null); assert.equal(history.data?.length, 6);
    assert.deepEqual(history.data?.map((h) => h.operation), ["attend", "cancel", "attend", "correct", "correct", "correct"]);
    assert.equal(history.data![1].before_attended_at, history.data![0].after_attended_at);
    assert.equal(history.data![3].actor_id, lead.id); assert.equal(history.data![3].reason, "本人から誤操作の申告");
    assert.equal((await publicClient().from("attendance_audit").select("*")).error?.code, "42501");
    assert.deepEqual((await multi.client.from("attendance_audit").select("*").eq("activity_id", target)).data, []);
    assert.deepEqual((await operator.client.from("attendance_audit").select("*").eq("activity_id", target)).data, []);
    assert.equal((await lead.client.from("attendance_audit").delete().eq("activity_id", target)).error?.code, "42501");
    assert.equal((await lead.client.from("activity_attendance").delete().eq("activity_id", target)).error?.code, "42501");
    const ownCorrection = { ...add, target: own, subject: operator.id, expected_revision: 0, request_id: randomUUID() };
    assert.equal((await operator.client.rpc("change_attendance", ownCorrection)).error, null);
    await admin.from("operator_department_scopes").delete().eq("member_id", operator.id);
    assert.equal((await operator.client.rpc("change_attendance", ownCorrection)).error?.code, "42501");
    await admin.from("members").update({ status: "suspended" }).eq("id", member.id);
    assert.equal((await member.client.rpc("change_attendance", request)).error?.code, "42501");
    assert.deepEqual((await member.client.from("attendance_audit").select("*")).data, []);
    assert.equal((await lead.client.rpc("change_attendance", change("correct", 6, { reason: "停止会員の追加不可", corrected_at: start }))).error?.code, "22023");
    assert.equal((await lead.client.rpc("change_attendance", change("correct", 6, { reason: "停止会員の記録取消" }))).error, null);
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", member.id);
    await admin.from("operator_department_scopes").upsert({ member_id: operator.id, department_id: "app-development" });
    await admin.from("activities").delete().in("id", [target, own]);
  }
});
