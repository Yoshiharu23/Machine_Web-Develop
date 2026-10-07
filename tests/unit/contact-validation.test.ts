import assert from "node:assert/strict";
import { test } from "node:test";
import { validateContact } from "../../src/features/contact/validation.ts";
const valid = { email: " TEST@example.test ", category: "membership", nickname: "", body: "問い合わせ" };
test("問い合わせ入力を正規化し、必須・種別・空白・文字数を検証", () => {
  const result = validateContact(valid);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.email, "test@example.test");
  for (const changes of [{ email: "invalid" }, { email: "a\nb@example.test" }, { category: "toString" }, { category: "unknown" }, { body: " \n\t" }, { nickname: 42 }, { nickname: "あ".repeat(81) }, { body: "あ".repeat(3001) }]) {
    assert.equal(validateContact({ ...valid, ...changes }).ok, false);
  }
  assert.equal(validateContact({ ...valid, body: "😀".repeat(3000) }).ok, true);
  assert.equal(validateContact({ ...valid, body: "😀".repeat(3001) }).ok, false);
  const newline = validateContact({ ...valid, body: "あ\r\nい" });
  if (newline.ok) assert.equal(newline.value.body, "あ\nい");
});
