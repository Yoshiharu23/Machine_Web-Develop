import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import type { LibraryResults } from "../../src/features/materials/library.ts";
const { admin, publicClient } = localClients();
async function login(email = "member@example.test") {
  const client = publicClient();
  const signed = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
  assert.equal(signed.error, null); return { client, id: signed.data.user!.id };
}
test("日本語の複合検索・年度なし・新着/古い順・大量ページ分割をRLS内で行う", async () => {
  const { client, id: author } = await login(); const marker = `検索検証${randomUUID()}`;
  const ids = Array.from({ length: 39 }, () => randomUUID());
  try {
    assert.equal((await admin.from("access_resources").insert(ids.map((id, i) => ({ id, visibility: i === 38 ? "confidential" as const : "members" as const })))).error, null);
    assert.equal((await admin.from("materials").insert(ids.map((id, i) => ({ id, title: `${marker} 日本語${i}`, description: "説明も対象：百分率100%_literal", file_url: `https://example.test/${id}.pdf`, file_type: "pdf" as const, academic_year: i % 2 ? 2026 : null, category_id: i % 2 ? "study" : "reference", tags: ["分析"], created_by: author, updated_by: author, created_at: new Date(Date.UTC(2020, 0, i + 1)).toISOString(), source_status: i === 37 ? "pending" as const : "verified" as const, ...(i === 36 ? { deleted_at: new Date().toISOString(), deleted_by: author } : {}) })))).error, null);
    assert.equal((await admin.from("material_departments").insert(ids.filter((_, i) => i % 2 === 0).map((id) => ({ material_id: id, department_id: "finance" })))).error, null);
    const search = async (args = {}) => {
      const result = await client.rpc("search_materials", { keyword: marker, ...args }); assert.equal(result.error, null); return result.data as LibraryResults;
    };
    const seen: string[] = [];
    for (let page = 1; page <= 3; page++) {
      const result = await search({ page_number: page, sort_order: "oldest" }); assert.equal(result.total, 36); assert.equal(result.items.length, 12);
      seen.push(...result.items.map((row) => row.id)); assert.ok(result.items.every((row) => !("file_url" in row)));
    }
    assert.deepEqual(seen, ids.slice(0, 36)); assert.equal(new Set(seen).size, 36);
    assert.equal((await search()).items[0].id, ids[35]);
    assert.equal((await search({ page_number: 4 })).items.length, 0);
    const filtered = await search({ department_filter: "finance", year_filter: "none", category_filter: "reference", tag_filter: "分析" }); assert.equal(filtered.total, 18);
    assert.equal((await search({ department_filter: "common", year_filter: "2026", category_filter: "study" })).total, 18);
    assert.equal((await search({ tag_filter: "分析ではない" })).total, 0);
    assert.equal((await search({ keyword: "100%_literal" })).total, 36); // % と _ はワイルドカードではない。
    assert.equal((await search({ keyword: "%,title.ilike.*" })).total, 0);
    assert.equal((await client.rpc("search_materials", { page_number: 0 })).error?.code, "22023");
    await admin.from("members").update({ status: "suspended" }).eq("id", author);
    assert.equal((await client.rpc("search_materials", { keyword: marker })).error?.code, "42501");
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", author);
    await admin.from("materials").delete().in("id", ids); await admin.from("access_resources").delete().in("id", ids);
  }
});
test("未認証・停止・権限外の検索件数とメタデータを返さず、許可回収を反映する", async () => {
  assert.equal((await publicClient().rpc("search_materials", {})).error?.code, "42501");
  const operator = await login("operator@example.test"); const member = await login(); const suspended = await login("suspended@example.test");
  assert.equal((await suspended.client.rpc("search_materials", {})).error?.code, "42501");
  const privateId = "06000000-0000-4000-8000-000000000003";
  const query = { keyword: "【架空】幹部会議" };
  assert.deepEqual((await operator.client.rpc("search_materials", query)).data, { total: 0, items: [] });
  assert.equal(((await member.client.rpc("search_materials", query)).data as LibraryResults).total, 1);
  try {
    await admin.from("resource_grants").delete().eq("resource_id", privateId).eq("member_id", member.id);
    assert.deepEqual((await member.client.rpc("search_materials", query)).data, { total: 0, items: [] });
  } finally { await admin.from("resource_grants").upsert({ resource_id: privateId, member_id: member.id }); }
});
