import assert from "node:assert/strict";
import { test } from "node:test";
import { profileForbiddenMessage } from "../../src/features/profile/save-error.ts";

test("Origin拒否を会員資格エラーと区別し、未知のレスポンス本文は表示しない", () => {
  const message = profileForbiddenMessage({ code: "INVALID_ORIGIN", error: "untrusted" });
  assert.match(message, /このURLからは保存できません/);
  assert.doesNotMatch(message, /会員資格|untrusted/);
  for (const body of [null, undefined, "invalid", {}, { code: "UNKNOWN", error: "untrusted" }]) {
    assert.match(profileForbiddenMessage(body), /会員資格/);
    assert.doesNotMatch(profileForbiddenMessage(body), /untrusted/);
  }
});
