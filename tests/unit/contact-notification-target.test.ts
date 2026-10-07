import assert from "node:assert/strict";
import { test } from "node:test";
import { notificationTarget } from "../../src/features/contact/notification-target.ts";
test("通知リンクはUUIDの案件番号だけ受け付け、任意URL・クエリ・不正値を拒否", () => {
  const id = "ab12cd34-5678-4abc-9def-0123456789ab";
  assert.equal(notificationTarget(`#${id.toUpperCase()}`), id);
  for (const hash of ["", "#", id, "#https://attacker.example", `#${id}?token=secret`, `#${id}/extra`, `#${id}%00`, "#javascript:alert(1)"]) {
    assert.equal(notificationTarget(hash), null);
  }
});
