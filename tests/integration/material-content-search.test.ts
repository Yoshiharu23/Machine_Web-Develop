import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import type { MaterialSearchResults } from "../../src/features/materials/search.ts";

const { admin, publicClient } = localClients();

async function login(email = "member@example.test") {
  const client = publicClient();
  const signed = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
  assert.equal(signed.error, null);
  return { client, id: signed.data.user!.id };
}

test("確認済み・readyの本文だけを閲覧権限内で検索し、該当箇所を返す", async () => {
  const { client, id: author } = await login();
  const visibleId = randomUUID();
  const pendingId = randomUUID();
  const privateId = randomUUID();
  const ids = [visibleId, pendingId, privateId];
  try {
    assert.equal((await admin.from("access_resources").insert([
      { id: visibleId, visibility: "members" },
      { id: pendingId, visibility: "members" },
      { id: privateId, visibility: "confidential" },
    ])).error, null);
    assert.equal((await admin.from("materials").insert(ids.map((id, index) => ({
      id, title: `本文検索検証${index}`, description: "", file_url: `https://example.test/${id}.pdf`,
      file_type: "pdf" as const, academic_year: 2026, category_id: "study", tags: [],
      created_by: author,
      updated_by: author,
      source_status: index === 1 ? "pending" as const : "verified" as const,
    })))).error, null);
    assert.equal((await admin.from("material_contents").insert(ids.map((id, index) => ({
      material_id: id, status: index === 0 ? "ready" as const : "pending" as const,
      mime_type: "application/pdf",
    })))).error, null);
    assert.equal((await admin.from("material_chunks").insert([{
      material_id: visibleId, chunk_index: 0, content: "B07統合専用語の勉強会では分類モデルを扱いました。",
      page_number: 4, section_title: "機械学習入門", content_hash: randomUUID(),
    }, {
      material_id: pendingId, chunk_index: 0, content: "B07統合専用語の非公開取り込み本文です。",
      page_number: 1, section_title: "非公開", content_hash: randomUUID(),
    }, {
      material_id: privateId, chunk_index: 0, content: "B07統合専用語の機密本文です。",
      page_number: 2, section_title: "機密", content_hash: randomUUID(),
    }])).error, null);

    const result = await client.rpc("search_material_content", { keyword: "B07統合専用語" });
    assert.equal(result.error, null);
    const data = result.data as MaterialSearchResults;
    assert.equal(data.total, 1);
    assert.equal(data.items[0].id, visibleId);
    assert.equal(data.items[0].matches[0].page_number, 4);
    assert.equal(data.items[0].matches[0].section_title, "機械学習入門");
    assert.equal((await client.from("material_chunks").select("*")).error?.code, "42501");
  } finally {
    await admin.from("material_chunks").delete().in("material_id", ids);
    await admin.from("material_contents").delete().in("material_id", ids);
    await admin.from("materials").delete().in("id", ids);
    await admin.from("access_resources").delete().in("id", ids);
  }
});
