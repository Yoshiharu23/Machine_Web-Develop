import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeDatabricksResults } from "../../src/lib/databricks/merge-material-search.ts";
import type { MaterialSearchResults } from "../../src/features/materials/search.ts";

const local: MaterialSearchResults = {
  total: 1,
  items: [{
    id: "06000000-0000-4000-8000-000000000001", title: "閲覧可能資料", description: "",
    file_type: "pdf", academic_year: 2026, category_id: "study", file_url: "https://drive.google.com/file/d/fixture/view",
    score: 1, matches: [{ content: "根拠", page_number: 1, section_title: "概要" }],
  }],
};

test("Databricks結果はSupabaseで許可した資料IDだけを返す", () => {
  const result = mergeDatabricksResults({
    items: [
      { material_id: local.items[0].id, score: 0.9, summary: "要約" },
      { material_id: "06000000-0000-4000-8000-000000000099", score: 1, summary: "漏えい対象" },
    ],
  }, new Set([local.items[0].id]), local);
  assert.equal(result.total, 1);
  assert.equal(result.items[0].summary, "要約");
});
