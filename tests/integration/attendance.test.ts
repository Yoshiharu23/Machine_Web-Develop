import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import type { ActivityInput } from "../../src/types/database.ts";

test("出席の実DB検証：本人識別・時間・二重要求・所属・運用範囲・資格回収", async () => {
  const { admin, publicClient } = localClients();
  async function login(email: string) {
    const client = publicClient();
    const result = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
    assert.equal(result.error, null);
    return { client, id: result.data.user!.id };
  }
  const member = await login("member@example.test"), operator = await login("operator@example.test"), lead = await login("lead@example.test"), suspended = await login("suspended@example.test");
  async function save(client: typeof lead.client, id: string, changes: Partial<ActivityInput>) {
    const { data } = await admin.from("activities").select("*").eq("id", id).single();
    assert.ok(data);
    const { title, description, location, department_id, starts_at, ends_at, cancelled, visibility } = data;
    return client.rpc("save_activity", { target: id, request_id: randomUUID(), expected_revision: data.revision,
      payload: { title, description, location, department_id, starts_at, ends_at, cancelled, visibility, ...changes }, reason: "出席整合性の検証" });
  }
  const ids = Array.from({ length: 7 }, () => randomUUID());
  const now = Date.now();
  const base: ActivityInput = { title: "出席DB検証", description: "架空の活動", location: "検証室", department_id: "finance", starts_at: new Date(now - 3600000).toISOString(), ends_at: new Date(now + 3600000).toISOString(), cancelled: false };
  const events = [base, { ...base, department_id: null }, { ...base, department_id: "ai-data" }, { ...base, starts_at: new Date(now + 1800000).toISOString() }, { ...base, starts_at: new Date(now - 7200000).toISOString(), ends_at: new Date(now - 3600000).toISOString() }, { ...base, cancelled: true }, { ...base, department_id: "app-development" }];
  const inserted = await admin.from("activities").insert(events.map((event, i) => ({ ...event, id: ids[i], created_by: lead.id })));
  assert.equal(inserted.error, null);
  try {
    assert.equal((await publicClient().rpc("record_attendance", { target: ids[0] })).error?.code, "42501");
    assert.equal((await publicClient().from("activities").select("*")).error?.code, "42501");
    assert.equal((await suspended.client.rpc("record_attendance", { target: ids[0] })).error?.code, "42501");
    assert.deepEqual((await member.client.from("activities").select("id").eq("id", ids[2])).data, []);
    assert.equal((await member.client.rpc("record_attendance", { target: ids[2] })).error?.code, "42501");
    assert.equal((await member.client.rpc("record_attendance", { target: randomUUID() })).error?.code, "42501");
    for (const id of ids.slice(3, 6)) assert.equal((await member.client.rpc("record_attendance", { target: id })).error?.code, "22023");
    const attempts = await Promise.all(Array.from({ length: 4 }, () => member.client.rpc("record_attendance", { target: ids[0] })));
    for (const result of attempts) { assert.equal(result.error, null); assert.equal(result.data, attempts[0].data); }
    assert.ok(Date.parse(attempts[0].data!) >= now);
    const rows = await admin.from("activity_attendance").select("*").eq("activity_id", ids[0]);
    assert.equal(rows.data?.length, 1); assert.equal(rows.data![0].member_id, member.id);
    assert.equal((await member.client.rpc("record_attendance", { target: ids[1] })).error, null);
    assert.equal((await lead.client.rpc("record_attendance", { target: ids[1] })).error, null);
    const own = await member.client.from("activity_attendance").select("*").eq("activity_id", ids[1]);
    assert.equal(own.data?.length, 1); assert.equal(own.data![0].member_id, member.id);
    assert.equal((await member.client.from("activity_attendance").insert({ activity_id: ids[1], member_id: lead.id, attended_at: "2000-01-01" })).error?.code, "42501");
    assert.equal((await member.client.from("activity_attendance").update({ attended_at: "2000-01-01" }).eq("activity_id", ids[0])).error?.code, "42501");
    assert.equal((await member.client.from("activity_attendance").delete().eq("activity_id", ids[0])).error?.code, "42501");
    assert.equal((await member.client.rpc("activity_roster", { target: ids[1] })).error?.code, "42501");
    assert.equal((await operator.client.rpc("activity_roster", { target: ids[1] })).error?.code, "42501");
    assert.equal((await lead.client.rpc("activity_roster", { target: ids[1] })).data?.length, 2);
    assert.equal((await member.client.from("activities").insert(base)).error?.code, "42501");
    assert.equal((await save(member.client, ids[0], { location: "会員による変更" })).error?.code, "42501");
    assert.equal((await save(operator.client, ids[0], { location: "担当外の変更" })).error?.code, "42501");
    const moved = await save(operator.client, ids[6], { location: "担当部門の新教室" });
    assert.equal(moved.error, null); assert.equal((await admin.from("activities").select("location").eq("id", ids[6]).single()).data?.location, "担当部門の新教室");
    const sharedLocation = await save(lead.client, ids[1], { location: "共通活動の新教室" });
    assert.equal(sharedLocation.error, null);
    assert.equal((await member.client.from("activities").select("location").eq("id", ids[1]).single()).data?.location, "共通活動の新教室");
    assert.equal((await member.client.from("activities").select("location").eq("id", ids[0]).single()).data?.location, base.location);
    assert.equal((await operator.client.from("activities").insert({ ...base, department_id: null })).error?.code, "42501");
    assert.equal((await save(operator.client, ids[0], { cancelled: true })).error?.code, "42501");
    assert.equal((await save(operator.client, ids[6], { cancelled: true })).error, null);
    assert.equal((await operator.client.rpc("activity_roster", { target: ids[6] })).error, null);
    assert.equal((await lead.client.from("activities").update({ department_id: "ai-data" }).eq("id", ids[0])).error?.code, "42501");
    assert.equal((await save(lead.client, ids[0], { ends_at: base.starts_at })).error?.code, "23514");
    assert.equal((await save(lead.client, ids[0], { cancelled: true })).error, null);
    assert.equal((await member.client.rpc("record_attendance", { target: ids[0] })).data, attempts[0].data);
    await admin.from("members").update({ status: "suspended" }).eq("id", member.id);
    assert.equal((await member.client.rpc("record_attendance", { target: ids[1] })).error?.code, "42501");
    assert.deepEqual((await member.client.from("activity_attendance").select("*")).data, []);
    await admin.from("operator_department_scopes").delete().eq("member_id", operator.id);
    assert.equal((await operator.client.rpc("activity_roster", { target: ids[6] })).error?.code, "42501");
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", member.id);
    await admin.from("operator_department_scopes").upsert({ member_id: operator.id, department_id: "app-development" });
    await admin.from("activities").delete().in("id", ids);
  }
});
