import { recordAttendance } from "./attendance-helper.ts";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";

test("活動予定：公開投影・権限・版競合・再試行・履歴・出席の保持", async () => {
  const { admin, publicClient } = localClients();
  async function login(email: string) {
    const client = publicClient();
    const result = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
    assert.equal(result.error, null);
    return client;
  }
  const lead = await login("lead@example.test"), member = await login("member@example.test"), operator = await login("operator@example.test");
  const anon = publicClient(), target = randomUUID(), second = randomUUID();
  const now = Date.now();
  const payload = { title: "活動予定DB検証", description: "非公開の内部案内", location: "検証室", department_id: "finance", starts_at: new Date(now - 3600000).toISOString(), ends_at: new Date(now + 3600000).toISOString(), cancelled: false, visibility: "members" };
  const create = { request_id: randomUUID(), target, expected_revision: 0, payload, reason: "新規登録" };
  async function revision() {
    const result = await admin.from("activities").select("*").eq("id", target).single();
    assert.equal(result.error, null); return result.data!;
  }
  async function update(changes: object, reason: string) {
    const row = await revision();
    const { title, description, location, department_id, starts_at, ends_at, cancelled, visibility } = row;
    return lead.rpc("save_activity", { request_id: randomUUID(), target, expected_revision: row.revision, payload: { title, description, location, department_id, starts_at, ends_at, cancelled, visibility, ...changes }, reason });
  }
  async function published(past = false) {
    const result = await anon.rpc("public_activity_schedule", { past, page_number: 1 });
    assert.equal(result.error, null); return result.data!.items.find((a) => a.id === target);
  }
  try {
    assert.equal((await anon.rpc("save_activity", create)).error?.code, "42501");
    assert.equal((await member.rpc("save_activity", create)).error?.code, "42501");
    assert.equal((await operator.rpc("save_activity", create)).error?.code, "42501");
    const created = await Promise.all([lead.rpc("save_activity", create), lead.rpc("save_activity", create)]);
    for (const result of created) { assert.equal(result.error, null); assert.equal(result.data, target); }
    assert.equal((await revision()).revision, 1);
    assert.equal(await published(), undefined);
    assert.equal((await lead.rpc("save_activity", { ...create, reason: "異なる送信内容" })).error?.code, "22023");
    assert.equal((await recordAttendance(member, target)).error, null);
    const attendance = await admin.from("activity_attendance").select("*").eq("activity_id", target);
    const writes = await Promise.all(["公開教室A", "公開教室B"].map((location) => lead.rpc("save_activity", {
      ...create, request_id: randomUUID(), expected_revision: 1, payload: { ...payload, visibility: "public", location }, reason: "同時更新検証",
    })));
    assert.equal(writes.filter((r) => !r.error).length, 1);
    assert.equal(writes.filter((r) => r.error?.code === "40001").length, 1);
    assert.equal((await revision()).revision, 2);
    const visible = (await published())!;
    assert.equal(visible.id, target);
    assert.deepEqual(Object.keys(visible).sort(), ["id", "title", "location", "department_id", "starts_at", "ends_at", "cancelled"].sort());
    assert.equal((await anon.from("activities").select("*")).error?.code, "42501");
    assert.equal((await anon.from("activity_audit").select("*")).error?.code, "42501");
    assert.deepEqual((await member.from("activity_audit").select("*").eq("activity_id", target)).data, []);
    assert.deepEqual((await operator.from("activity_audit").select("*").eq("activity_id", target)).data, []);
    assert.equal((await lead.from("activities").update({ location: "直接上書き" }).eq("id", target)).error?.code, "42501");
    assert.equal((await lead.from("activity_audit").delete().eq("activity_id", target)).error?.code, "42501");
    assert.equal((await update({ department_id: "ai-data" }, "所属変更拒否")).error?.code, "22023");
    assert.equal((await update({ ends_at: payload.starts_at }, "同時刻拒否")).error?.code, "23514");
    assert.equal((await update({ ends_at: "infinity" }, "無限日時拒否")).error?.code, "23514");
    assert.equal((await update({ cancelled: true }, "天候による中止")).error, null);
    assert.equal((await published())?.cancelled, true);
    const row = await revision();
    assert.equal(row.revision, 3);
    assert.equal((await update({ cancelled: false, starts_at: new Date(now - 7200000).toISOString(), ends_at: new Date(now - 3600000).toISOString() }, "過去の日程へ訂正")).error, null);
    assert.equal(await published(), undefined);
    assert.equal((await published(true))?.cancelled, false);
    assert.deepEqual((await admin.from("activity_attendance").select("*").eq("activity_id", target)).data, attendance.data);
    const history = await lead.from("activity_audit").select("*").eq("activity_id", target).order("occurred_at");
    assert.equal(history.error, null);
    assert.deepEqual(history.data?.map((h) => h.action), ["create", "update", "cancel", "restore"]);
    assert.equal(history.data?.[0].before_state, null);
    assert.equal(history.data?.[2].before_state?.cancelled, false);
    assert.equal(history.data?.[2].after_state.cancelled, true);
    assert.equal(history.data?.[2].reason, "天候による中止");
    assert.equal((await update({ visibility: "members" }, "非公開に戻す")).error, null);
    assert.equal(await published(true), undefined);
    assert.equal((await anon.rpc("public_activity_schedule", { past: false, page_number: 0 })).error?.code, "22023");
    // 担当範囲内の登録は許可され、担当資格の回収は既存セッションにも反映される。
    const operatorRequest = { ...create, target: second, request_id: randomUUID(), payload: { ...payload, department_id: "app-development" } };
    assert.equal((await operator.rpc("save_activity", operatorRequest)).error, null);
    const op = await operator.auth.getUser();
    await admin.from("operator_department_scopes").delete().eq("member_id", op.data.user!.id);
    assert.equal((await operator.rpc("save_activity", operatorRequest)).error?.code, "42501");
    await admin.from("operator_department_scopes").upsert({ member_id: op.data.user!.id, department_id: "app-development" });
  } finally {
    const op = await operator.auth.getUser();
    await admin.from("operator_department_scopes").upsert({ member_id: op.data.user!.id, department_id: "app-development" });
    await admin.from("activities").delete().in("id", [target, second]);
  }
});

test("公開予定の20件ページ分割は日時が同じでも重複せず、会員限定を数えない", async () => {
  const { admin, publicClient } = localClients();
  const anon = publicClient();
  const baseline = await anon.rpc("public_activity_schedule", { past: true, page_number: 1 });
  assert.equal(baseline.error, null);
  const lead = (await admin.auth.admin.listUsers()).data.users.find((u) => u.email === "lead@example.test")!;
  const ids: string[] = Array.from({ length: 22 }, () => randomUUID());
  const rows = ids.map((id, i) => ({ id, created_by: lead.id, title: `ページ分割検証${i}`, description: "非公開案内", location: "", department_id: null,
    starts_at: "2026-01-01T00:00:00Z", ends_at: "2026-01-01T01:00:00Z", cancelled: i === 1, visibility: i === 21 ? "members" as const : "public" as const }));
  try {
    assert.equal((await admin.from("activities").insert(rows)).error, null);
    const all = [];
    const total = baseline.data!.total + 21;
    for (let page = 1; page <= Math.ceil(total / 20); page++) {
      const result = await anon.rpc("public_activity_schedule", { past: true, page_number: page });
      assert.equal(result.error, null); assert.equal(result.data!.total, total);
      assert.equal(result.data!.items.length, Math.min(20, total - (page - 1) * 20));
      all.push(...result.data!.items);
    }
    assert.equal(new Set(all.map((a) => a.id)).size, total);
    assert.deepEqual(all.filter((a) => ids.includes(a.id)).map((a) => a.id), ids.slice(0, 21).sort());
    assert.equal(all.find((a) => a.id === ids[1])?.cancelled, true);
    assert.equal(all.some((a) => a.id === ids[21]), false);
  } finally { await admin.from("activities").delete().in("id", ids); }
});
