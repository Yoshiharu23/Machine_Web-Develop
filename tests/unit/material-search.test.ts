import assert from "node:assert/strict";
import { test } from "node:test";
import { splitMaterialText } from "../../src/features/materials/search.ts";

test("本文を段落単位でチャンク化し、ページと見出しを保持する", () => {
  const chunks = splitMaterialText({
    text: "最初の段落。\n\n次の段落。",
    pageNumber: 4,
    sectionTitle: "概要",
  }, 200);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].content, "最初の段落。\n\n次の段落。");
  assert.equal(chunks[0].pageNumber, 4);
  assert.equal(chunks[0].sectionTitle, "概要");
});

test("長い段落は検索可能なサイズに分割する", () => {
  const chunks = splitMaterialText({ text: "あ".repeat(450) }, 200);
  assert.deepEqual(chunks.map((chunk) => chunk.chunkIndex), [0, 1, 2]);
  assert.ok(chunks.every((chunk) => chunk.content.length <= 200));
});

test("空白だけの本文はチャンクを作らない", () => {
  assert.deepEqual(splitMaterialText({ text: " \n\t " }, 200), []);
});

test("チャンクサイズの範囲外を拒否する", () => {
  assert.throws(() => splitMaterialText({ text: "本文" }, 100), RangeError);
});
