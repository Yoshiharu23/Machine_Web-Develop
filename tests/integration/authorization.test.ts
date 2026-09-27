import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";

const { admin, publicClient } = localClients();
async function signIn(email: string) {
  const client = publicClient();
  const login = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
  assert.equal(login.error, null);
  return { client, id: login.data.user!.id };
}

test("所属・担当・機密のRLSを分離し、責任者にも機密の暗黙許可を与えない", async () => {
  const member = await signIn("member@example.test");
  const operator = await signIn("operator@example.test");
  const lead = await signIn("lead@example.test");
  const ids = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  assert.equal((await admin.from("access_resources").insert([
    { id: ids[0], visibility: "members" }, { id: ids[1], visibility: "department", department_id: "finance" },
    { id: ids[2], visibility: "department", department_id: "app-development" }, { id: ids[3], visibility: "confidential" },
  ])).error, null);
  try {
    for (const [client, allowed] of [[publicClient(), []], [member.client, [ids[0], ids[1]]], [operator.client, [ids[0], ids[2]]], [lead.client, [ids[0], ids[1]]]] as const) {
      const rows = await client.from("access_resources").select("id").in("id", ids);
      assert.equal(rows.error, null);
      assert.deepEqual(rows.data!.map((r) => r.id).sort(), [...allowed].sort());
    }
    assert.equal((await admin.from("resource_grants").insert({ resource_id: ids[3], member_id: member.id })).error, null);
    assert.equal((await member.client.from("access_resources").select("id").eq("id", ids[3])).data?.length, 1);
    assert.equal((await lead.client.from("access_resources").select("id").eq("id", ids[3])).data?.length, 0);
    assert.equal((await lead.client.from("resource_grants").insert({ resource_id: ids[3], member_id: lead.id })).error?.code, "42501");
    assert.equal((await admin.from("resource_grants").delete().eq("resource_id", ids[3])).error, null);
    assert.equal((await member.client.from("access_resources").select("id").eq("id", ids[3])).data?.length, 0);
    assert.equal((await member.client.rpc("can_operate_department", { department: "finance" })).data, false);
    assert.equal((await operator.client.rpc("can_operate_department", { department: "app-development" })).data, true);
    assert.equal((await operator.client.rpc("can_operate_department", { department: "finance" })).data, false);
    assert.equal((await lead.client.rpc("can_operate_department", { department: "app-development" })).data, true);
    assert.equal((await lead.client.rpc("can_operate_department", { department: "unknown" })).data, false);
  } finally { await admin.from("access_resources").delete().in("id", ids); }
});

test("表示名のみ自己編集可能。資格・所属・自己昇格・他人編集・監査閲覧を拒否", async () => {
  const member = await signIn("member@example.test");
  const lead = await signIn("lead@example.test");
  try {
    const own = await member.client.from("members").update({ display_name: "変更テスト" }).eq("id", member.id).select("id");
    assert.equal(own.error, null); assert.equal(own.data?.length, 1);
    assert.equal((await member.client.from("members").update({ status: "suspended" }).eq("id", member.id)).error?.code, "42501");
    const other = await member.client.from("members").update({ display_name: "改ざん" }).eq("id", lead.id).select("id");
    assert.equal(other.error, null); assert.deepEqual(other.data, []);
    for (const client of [member.client, lead.client]) {
      assert.equal((await client.from("department_memberships").insert({ member_id: member.id, department_id: "ai-data" })).error?.code, "42501");
      assert.equal((await client.from("operator_department_scopes").insert({ member_id: member.id, department_id: "ai-data" })).error?.code, "42501");
      assert.equal((await client.from("access_audit").select("*")).error?.code, "42501");
      assert.equal((await client.rpc("configure_member", { member_id: member.id, display_name: "不正", member_status: "active", departments: [], operation_role: "operations_lead", scopes: [], reason: "不正" })).error?.code, "42501");
    }
    // メタデータを書き換えても認可に影響しない。
    assert.equal((await member.client.auth.updateUser({ data: { role: "operations_lead", status: "active" } })).error, null);
    assert.equal((await member.client.rpc("can_operate_department", { department: "finance" })).data, false);
  } finally { await admin.from("members").update({ display_name: "テスト一般会員" }).eq("id", member.id); }
});

test("既存セッションの次の要求で所属・役割回収・停止・退会を反映し、変更は監査と原子的に記録", async () => {
  const operator = await signIn("operator@example.test");
  const resource = randomUUID();
  await admin.from("access_resources").insert({ id: resource, visibility: "department", department_id: "app-development" });
  const args = { member_id: operator.id, display_name: "テスト運用担当", member_status: "active", departments: ["app-development"], operation_role: "operator" as string | null, scopes: ["app-development"], reason: "B04自動テスト" };
  const configure = async (changes: Partial<typeof args>) => assert.equal((await admin.rpc("configure_member", { ...args, ...changes })).error, null);
  try {
    await configure({ departments: [] }); // 所属を外しても担当がある間は読める。
    assert.equal((await operator.client.from("access_resources").select("id").eq("id", resource)).data?.length, 1);
    await configure({ departments: [], operation_role: "operations_lead", scopes: [] });
    assert.equal((await operator.client.from("access_resources").select("id").eq("id", resource)).data?.length, 0);
    await configure({ operation_role: null, scopes: [] });
    assert.equal((await operator.client.rpc("can_operate_department", { department: "app-development" })).data, false);
    for (const member_status of ["suspended", "withdrawn"]) {
      await configure({ member_status });
      assert.equal((await operator.client.auth.getUser()).error, null); // 同じJWTでもRLSは拒否する。
      assert.deepEqual((await operator.client.from("members").select("*")).data, []);
      assert.deepEqual((await operator.client.from("access_resources").select("id").eq("id", resource)).data, []);
      assert.equal((await operator.client.rpc("can_operate_department", { department: "app-development" })).data, false);
    }
    const audit = await admin.from("access_audit").select("*").eq("member_id", operator.id).eq("reason", args.reason);
    assert.equal(audit.error, null); assert.ok(audit.data!.length >= 5);
    assert.ok(audit.data!.every((row) => row.actor === "developer:Yoshiharu23" && row.before_state && row.after_state));
    const count = audit.data!.length;
    assert.ok((await admin.rpc("configure_member", { ...args, departments: ["unknown"] })).error);
    assert.equal((await admin.from("members").select("status").eq("id", operator.id).single()).data?.status, "withdrawn");
    assert.equal((await admin.from("access_audit").select("id").eq("member_id", operator.id).eq("reason", args.reason)).data?.length, count);
  } finally { await configure({}); await admin.from("access_resources").delete().eq("id", resource); }
});

test("技術管理用Authアカウントにも会員資格なしではアプリの権限を与えない", async () => {
  const password = readFixturePassword();
  const email = `technical-${randomUUID()}@example.test`;
  const user = await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "admin" } });
  assert.equal(user.error, null);
  try {
    const { client } = await signIn(email);
    assert.deepEqual((await client.from("members").select("*")).data, []);
    assert.equal((await client.rpc("can_operate_department", { department: "finance" })).data, false);
  } finally { await admin.auth.admin.deleteUser(user.data.user!.id); }
});
