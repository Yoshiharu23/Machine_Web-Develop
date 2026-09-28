import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { validateMaterialCommand } from "../../src/features/materials/management.ts";
const valid = { request_id: randomUUID(), target_id: randomUUID(), operation: "hide", expected_revision: 1, metadata: null, visibility: "", reason: "非表示の理由" };
test("管理操作の送信ID・対象ID・版・理由を検証する", () => {
  assert.equal(validateMaterialCommand(valid).ok, true);
  for (const changes of [{ request_id: "wrong" }, { target_id: "wrong" }, { operation: "delete" }, { expected_revision: -1 }, { expected_revision: 1.5 }, { reason: " " }, { reason: "字".repeat(501) }, { metadata: {} }, { actor_id: randomUUID() }]) assert.equal(validateMaterialCommand({ ...valid, ...changes }).ok, false);
});
test("登録・編集でも共通のメタデータ検証を通す", () => {
  assert.equal(validateMaterialCommand({ ...valid, operation: "create", visibility: "members", expected_revision: 0 }).ok, false);
  assert.equal(validateMaterialCommand({ ...valid, operation: "create", visibility: "members", expected_revision: 0, metadata: { title: "資料", description: "", file_url: "https://example.test", file_type: "pdf", academic_year: null, category_id: "other", tags: [], department_ids: [], managed_department_id: null } }).ok, true);
});
