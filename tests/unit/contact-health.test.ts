import assert from "node:assert/strict";
import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { contactHealth } from "../../scripts/lib/contact-health.ts";
const normal = { pending: 1, retrying: 1, exhausted: 0, stalled: 0, expired_leases: 0, accepted: 2 };
test("監視は滞留・再試行枯渇・期限切れを要対応とし、個人情報を出力しない", () => {
  assert.equal(contactHealth(normal).attention, false);
  for (const key of ["exhausted", "stalled", "expired_leases"]) assert.equal(contactHealth({ ...normal, [key]: 1 }).attention, true);
  assert.deepEqual(contactHealth({ ...normal, email: "hidden@example.test", body: "hidden" }).counts, normal);
  for (const invalid of [null, {}, [], { ...normal, pending: -1 }, { ...normal, pending: "1" }]) assert.throws(() => contactHealth(invalid));
});
test("監視コマンドの既定は接続・送信しない", () => {
  assert.match(execFileSync(process.execPath, ["scripts/contact-health.ts"], { encoding: "utf8" }), /接続・送信は行っていません/);
});
