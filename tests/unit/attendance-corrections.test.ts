import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { parseAttendanceChange } from "../../src/features/events/attendance-validation.ts";
test("訂正入力は理由・本人識別・版・日本時間の日付境界を検証する", () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ activity_id: randomUUID(), member_id: randomUUID(), request_id: randomUUID(), revision: "3", operation: "correct", state: "present", attended_at: "2026-10-11T00:01", reason: "本人から確認" })) form.set(key, value);
  assert.equal(parseAttendanceChange(form)?.corrected_at, "2026-10-10T15:01:00.000Z");
  form.set("attended_at", "2026-02-30T12:00"); assert.equal(parseAttendanceChange(form), null);
  form.set("state", "absent"); assert.equal(parseAttendanceChange(form)?.corrected_at, null);
  form.set("reason", " "); assert.equal(parseAttendanceChange(form), null);
  form.set("operation", "cancel"); assert.equal(parseAttendanceChange(form)?.operation, "cancel");
  form.set("revision", "-1"); assert.equal(parseAttendanceChange(form), null);
  form.set("revision", "0"); form.set("member_id", "other"); assert.equal(parseAttendanceChange(form), null);
});
