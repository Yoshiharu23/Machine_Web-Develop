import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import { materialFixtures } from "../../scripts/lib/material-fixtures.ts";
import type { MaterialInsert } from "../../src/types/database.ts";

const { admin, publicClient } = localClients();
const ids = materialFixtures.map(({ id }) => id);
async function login(email: string) {
  const client = publicClient();
  const result = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
  assert.equal(result.error, null);
  return { client, id: result.data.user!.id };
}
async function temporary() {
  const user = await login("lead@example.test");
  const id = randomUUID();
  assert.equal((await admin.from("access_resources").insert({ id, visibility: "members" })).error, null);
  const row: MaterialInsert = { id, title: "制約検証", file_url: `https://example.test/${id}`, file_type: "other", category_id: "other", created_by: user.id, updated_by: user.id, source_status: "verified" };
  assert.equal((await admin.from("materials").insert(row)).error, null);
  return { row, async clean() { await admin.from("materials").delete().eq("id", id); await admin.from("access_resources").delete().eq("id", id); } };
}

test("年度なし・複数部門・機密の架空資料を再現し、分類とACLを別管理する", async () => {
  const rows = await admin.from("materials").select("*").in("id", ids).order("id");
  assert.equal(rows.error, null); assert.equal(rows.data?.length, 3);
  assert.equal(rows.data![0].academic_year, null);
  assert.equal(rows.data![1].academic_year, 2026);
  const classification = await admin.from("material_departments").select("*").eq("material_id", ids[1]);
  assert.deepEqual(classification.data!.map((r) => r.department_id).sort(), ["ai-data", "finance"]);
  const acl = await admin.from("access_resources").select("*").eq("id", ids[1]).single();
  assert.equal(acl.data?.department_id, "finance");
  assert.equal((await admin.from("material_categories").select("id")).data?.length, 5);
});

test("資料タイトル・URL・タグ・部門分類にもACLと即時失効を適用する", async () => {
  const member = await login("member@example.test");
  const operator = await login("operator@example.test");
  const lead = await login("lead@example.test");
  const suspended = await login("suspended@example.test");
  for (const [client, allowed] of [[publicClient(), []], [suspended.client, []], [member.client, ids], [operator.client, [ids[0]]], [lead.client, [ids[0], ids[1]]]] as const) {
    const result = await client.from("materials").select("*").in("id", ids);
    assert.equal(result.error, null); assert.deepEqual(result.data!.map((r) => r.id).sort(), [...allowed].sort());
    const links = await client.from("material_departments").select("*").in("material_id", ids);
    assert.equal(links.error, null); assert.ok(links.data!.every((r) => (allowed as readonly string[]).includes(r.material_id)));
  }
  // AI部門への分類を付けても、AI所属だけではfinance限定資料を読めない。
  const multi = await login("multi@example.test");
  try {
    assert.equal((await admin.from("department_memberships").delete().eq("member_id", multi.id).eq("department_id", "finance")).error, null);
    assert.deepEqual((await multi.client.from("materials").select("*").eq("id", ids[1])).data, []);
    assert.equal((await admin.from("resource_grants").delete().eq("resource_id", ids[2]).eq("member_id", member.id)).error, null);
    assert.deepEqual((await member.client.from("materials").select("*").eq("id", ids[2])).data, []);
    assert.deepEqual((await member.client.from("material_departments").select("*").eq("material_id", ids[2])).data, []);
  } finally {
    await admin.from("department_memberships").upsert({ member_id: multi.id, department_id: "finance" });
    await admin.from("resource_grants").upsert({ resource_id: ids[2], member_id: member.id });
  }
});

test("一般会員・運用者ともB07前のメタデータ直接変更・自己許可を拒否する", async () => {
  for (const email of ["member@example.test", "operator@example.test", "lead@example.test"]) {
    const { client } = await login(email);
    assert.equal((await client.from("materials").update({ title: "改ざん" }).eq("id", ids[0])).error?.code, "42501");
    assert.equal((await client.from("materials").delete().eq("id", ids[0])).error?.code, "42501");
    assert.equal((await client.from("material_departments").insert({ material_id: ids[0], department_id: "finance" })).error?.code, "42501");
    assert.equal((await client.from("material_categories").insert({ id: "injected", name: "不正" })).error?.code, "42501");
  }
});

test("DB直接要求でも文字数・型・URL・重複・外部キーを検証する", async () => {
  const fixture = await temporary();
  try {
    const changes: Partial<MaterialInsert>[] = [{ title: "" }, { title: " 前後 " }, { title: "x".repeat(201) }, { title: "a\nb" }, { description: "x".repeat(5001) }, { file_url: "javascript:alert(1)" }, { file_url: "https://user:pass@example.test/" }, { file_url: "https://localhost/" }, { file_url: "https://example.test/a\nb" }, { file_url: "https://example.test\\evil/" }, { file_type: "colab" }, { file_type: "youtube" }, { academic_year: 1899 }, { tags: ["a", "a"] }, { tags: [" a"] }, { tags: ["x".repeat(41)] }, { tags: Array.from({ length: 21 }, (_, i) => String(i)) }, { category_id: "unknown" }, { managed_department_id: "unknown" }, { updated_by: randomUUID() }, { deleted_at: new Date().toISOString() }];
    for (const change of changes) assert.ok((await admin.from("materials").update(change).eq("id", fixture.row.id)).error, JSON.stringify(change));
    assert.equal((await admin.from("materials").update({ file_url: materialFixtures[0].url }).eq("id", fixture.row.id)).error?.code, "23505");
    assert.equal((await admin.from("materials").insert({ ...fixture.row, id: randomUUID(), file_url: `https://example.test/${randomUUID()}` })).error?.code, "23503");
    assert.equal((await admin.from("material_departments").insert({ material_id: fixture.row.id, department_id: "unknown" })).error?.code, "23503");
    const link = { material_id: fixture.row.id, department_id: "finance" };
    assert.equal((await admin.from("material_departments").insert(link)).error, null);
    assert.equal((await admin.from("material_departments").insert(link)).error?.code, "23505");
    assert.equal((await admin.from("access_resources").delete().eq("id", fixture.row.id)).error?.code, "23503");
  } finally { await fixture.clean(); }
});

test("論理削除でメタデータを隠して復元でき、重複と作成情報の改ざんを防ぐ", async () => {
  const fixture = await temporary();
  const member = await login("member@example.test");
  try {
    await admin.from("material_departments").insert({ material_id: fixture.row.id, department_id: "finance" });
    const before = (await admin.from("materials").select("*").eq("id", fixture.row.id).single()).data!;
    // DBのマイクロ秒精度とPC時計の差に依存せず、作成以後の削除日時を使う。
    assert.equal((await admin.from("materials").update({ deleted_at: before.created_at, deleted_by: fixture.row.created_by, updated_by: fixture.row.created_by }).eq("id", fixture.row.id)).error, null);
    assert.deepEqual((await member.client.from("materials").select("*").eq("id", fixture.row.id)).data, []);
    assert.deepEqual((await member.client.from("material_departments").select("*").eq("material_id", fixture.row.id)).data, []);
    const hidden = (await admin.from("materials").select("*").eq("id", fixture.row.id).single()).data!;
    assert.ok(hidden.updated_at >= before.updated_at);
    assert.equal(hidden.created_at, before.created_at);
    assert.equal((await admin.from("materials").insert({ ...fixture.row, id: randomUUID() })).error?.code, "23505");
    for (const change of [{ created_at: "2020-01-01T00:00:00Z" }, { created_by: member.id }, { id: randomUUID() }]) assert.equal((await admin.from("materials").update(change).eq("id", fixture.row.id)).error?.code, "22023");
    assert.equal((await admin.from("materials").update({ deleted_at: null, deleted_by: null, updated_at: "2000-01-01T00:00:00Z" }).eq("id", fixture.row.id)).error, null);
    const restored = await member.client.from("materials").select("*").eq("id", fixture.row.id).single();
    assert.equal(restored.error, null); assert.equal(restored.data?.file_url, fixture.row.file_url);
    assert.ok(restored.data!.updated_at >= hidden.updated_at);
  } finally { await fixture.clean(); }
});
