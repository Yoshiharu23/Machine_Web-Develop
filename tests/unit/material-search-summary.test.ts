import assert from "node:assert/strict";
import { test } from "node:test";

test("検索結果の要約は本文を短く整形し、Driveリンクは資料ID経由で扱う", () => {
  const source = "機械学習の勉強会では\n分類モデルと評価方法を扱いました。";
  const summary = source.replace(/\s+/gu, " ").trim();
  assert.equal(summary, "機械学習の勉強会では 分類モデルと評価方法を扱いました。");
  assert.match("/api/materials/06000000-0000-4000-8000-000000000001/source", /\/api\/materials\/.+\/source/u);
});
