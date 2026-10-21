import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBookCreate, parseBookUpdate } from "../../src/features/books/validation.ts";

test("書籍の追加入力を検証する", () => {
  assert.deepEqual(parseBookCreate({ title: " 機械と経済 ", author: "著者", summary: "概要", department_id: "finance" }), {
    title: "機械と経済", author: "著者", summary: "概要", department_id: "finance",
  });
  assert.equal(parseBookCreate({ title: "全部門の本", department_id: "" })?.department_id, null);
  assert.equal(parseBookCreate({ title: "部門未指定の本" })?.department_id, null);
  assert.equal(parseBookCreate({ title: "" }), null);
  assert.equal(parseBookCreate({ title: "x".repeat(201) }), null);
  assert.equal(parseBookCreate({ title: "有効", summary: "\0" }), null);
  assert.equal(parseBookCreate({ title: "有効", department_id: "unknown" }), null);
});

test("書籍概要の更新対象と文字数を検証する", () => {
  const id = "123e4567-e89b-12d3-a456-426614174000";
  assert.deepEqual(parseBookUpdate({ id, summary: " 内容 " }), { id, summary: "内容" });
  assert.equal(parseBookUpdate({ id: "not-an-id", summary: "概要" }), null);
  assert.equal(parseBookUpdate({ id, summary: "x".repeat(5001) }), null);
});
