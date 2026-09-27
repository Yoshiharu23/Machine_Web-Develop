import assert from "node:assert/strict";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { fixtures, readFixturePassword } from "../../scripts/lib/fixtures.ts";

const { admin, publicClient } = localClients();
const fixturePassword = readFixturePassword();
const privateTables = ["members", "department_memberships", "member_operation_roles", "operator_department_scopes"] as const;

test("自己登録を拒否し、管理APIで作成したアカウントだけを使う", async () => {
  const result = await publicClient().auth.signUp({ email: "uninvited@example.test", password: fixturePassword });
  assert.equal(result.error?.code, "signup_disabled");
  assert.equal(result.data.user, null);
});

test("公開キーでDBへ接続し、3部門だけを読める", async () => {
  const client = publicClient();
  const departments = await client.from("departments").select("id").order("id");
  assert.equal(departments.error, null);
  assert.deepEqual(departments.data?.map((row) => row.id), ["ai-data", "app-development", "finance"]);
  for (const table of privateTables) {
    const result = await client.from(table).select("*");
    assert.equal(result.error, null);
    assert.deepEqual(result.data, [], `${table} must be hidden from anonymous access`);
  }
});

test("架空アカウント5種でAuthへ接続し、有効会員は自分の情報だけを読める", async () => {
  for (const fixture of fixtures) {
    const client = publicClient();
    const login = await client.auth.signInWithPassword({ email: fixture.email, password: fixturePassword });
    assert.equal(login.error, null, `Auth failed for synthetic ${fixture.email}`);
    const verified = await client.auth.getUser();
    assert.equal(verified.error, null);
    assert.equal(verified.data.user?.email, fixture.email);
    for (const table of privateTables) {
      const result = await client.from(table).select("*");
      assert.equal(result.error, null);
      if (fixture.status === "suspended") assert.deepEqual(result.data, []);
      else for (const row of result.data!) assert.equal("member_id" in row ? row.member_id : row.id, login.data.user!.id);
    }
    const escalate = await client.from("member_operation_roles").insert({ member_id: login.data.user!.id, role: "operations_lead" });
    assert.equal(escalate.error?.code, "42501");
    const signout = await client.auth.signOut();
    assert.equal(signout.error, null);
    assert.equal((await client.auth.getSession()).data.session, null);
  }
});

test("会員資格・複数所属・運用役割・担当範囲を別管理できる", async () => {
  const members = await admin.from("members").select("*");
  assert.equal(members.error, null);
  assert.equal(members.data?.length, 5);
  assert.equal(members.data?.filter((member) => member.status === "suspended").length, 1);
  const memberships = await admin.from("department_memberships").select("*");
  const roles = await admin.from("member_operation_roles").select("*");
  const scopes = await admin.from("operator_department_scopes").select("*");
  for (const result of [memberships, roles, scopes]) assert.equal(result.error, null);
  assert.equal(memberships.data?.length, 6);
  assert.equal(roles.data?.length, 2);
  assert.equal(scopes.data?.length, 1);
  const multi = members.data!.find((member) => member.display_name === "テスト複数部門会員")!;
  assert.equal(memberships.data!.filter((row) => row.member_id === multi.id).length, 2);
});

test("資格の不正値・所属の重複・存在しない部門をDB制約で拒否する", async () => {
  const list = await admin.from("members").select("id").limit(1).single();
  assert.equal(list.error, null);
  const id = list.data!.id;
  const invalid = await admin.from("members").update({ display_name: "" }).eq("id", id);
  assert.equal(invalid.error?.code, "23514");
  // @ts-expect-error 型検査とは別にDBでも不正な会員資格を拒否することを確認する。
  const status = await admin.from("members").update({ status: "administrator" }).eq("id", id);
  assert.equal(status.error?.code, "23514");
  const foreign = await admin.from("department_memberships").insert({ member_id: id, department_id: "unknown" });
  assert.equal(foreign.error?.code, "23503");
  const existing = await admin.from("department_memberships").select("*").limit(1).single();
  assert.equal(existing.error, null);
  const duplicate = await admin.from("department_memberships").insert(existing.data!);
  assert.equal(duplicate.error?.code, "23505");
});
