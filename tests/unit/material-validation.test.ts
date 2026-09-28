import assert from "node:assert/strict";
import { test } from "node:test";
import { validateMaterialMetadata } from "../../src/features/materials/validation.ts";

const valid = { title: "資料", description: "説明", file_url: "https://example.test/document", file_type: "pdf", academic_year: null, category_id: "reference", tags: ["基礎"], department_ids: [], managed_department_id: null };
test("資料入力を正規化し、年度なし・複数部門を保持する", () => {
  const result = validateMaterialMetadata({ ...valid, title: " 資料 ", file_url: "https://EXAMPLE.test", department_ids: ["finance", "ai-data"] });
  assert.ok(result.ok);
  assert.equal(result.data.title, "資料"); assert.equal(result.data.file_url, "https://example.test/");
  assert.equal(result.data.academic_year, null); assert.deepEqual(result.data.department_ids, ["finance", "ai-data"]);
});
test("必須・文字数・型・年度・カテゴリを検証する", () => {
  for (const input of [null, [], { ...valid, title: " " }, { ...valid, title: "字".repeat(201) }, { ...valid, title: "a\nb" }, { ...valid, description: "字".repeat(5001) }, { ...valid, description: "a\0b" }, { ...valid, file_type: "html" }, { ...valid, academic_year: "2026" }, { ...valid, academic_year: 2026.5 }, { ...valid, academic_year: 1899 }, { ...valid, academic_year: 10000 }, { ...valid, category_id: "unknown" }]) assert.equal(validateMaterialMetadata(input).ok, false);
  assert.equal(validateMaterialMetadata({ ...valid, title: "😀".repeat(200), academic_year: 2026 }).ok, true);
});
test("危険なURLと種類・ホストの不一致を拒否する", () => {
  for (const file_url of ["javascript:alert(1)", "data:text/html,test", "http://example.test/a", "https://user:pass@example.test/a", "https://example.test:8443/a", "https://localhost/a", "https://127.0.0.1/a", "https://example.test/a\nb", "https://example.test\\evil", "https://example.test/" + "a".repeat(2048)]) assert.equal(validateMaterialMetadata({ ...valid, file_url }).ok, false, file_url);
  for (const file_type of ["colab", "youtube"]) assert.equal(validateMaterialMetadata({ ...valid, file_type }).ok, false);
  assert.equal(validateMaterialMetadata({ ...valid, file_type: "colab", file_url: "https://colab.research.google.com/drive/test" }).ok, true);
  assert.equal(validateMaterialMetadata({ ...valid, file_type: "youtube", file_url: "https://youtu.be/test" }).ok, true);
  assert.equal(validateMaterialMetadata({ ...valid, file_type: "youtube", file_url: "https://youtube.com.evil.test/watch?v=test" }).ok, false);
});
test("タグ・部門の重複と未知の分類を拒否する", () => {
  for (const tags of [["基礎", "基礎"], [""], [" 前後 "], [null], ["a\nb"], ["x".repeat(41)], Array.from({ length: 21 }, (_, i) => String(i)), "tag"]) assert.equal(validateMaterialMetadata({ ...valid, tags }).ok, false);
  for (const change of [{ department_ids: ["unknown"] }, { department_ids: ["finance", "finance"] }, { department_ids: null }, { managed_department_id: "unknown" }]) assert.equal(validateMaterialMetadata({ ...valid, ...change }).ok, false);
});
test("クライアント由来のACL・更新者・削除状態をメタデータ出力に混ぜない", () => {
  const result = validateMaterialMetadata({ ...valid, visibility: "members", updated_by: "attacker", deleted_at: "2026-01-01", id: "forged" });
  assert.ok(result.ok);
  for (const key of ["visibility", "updated_by", "deleted_at", "id"]) assert.equal(key in result.data, false);
});
