import assert from "node:assert/strict";
import { test } from "node:test";
import { parseActivity, attendanceState } from "../../src/features/events/validation.ts";
test("活動日時は日本時間として検証し、曖昧な日付と終了逆転を拒否する", () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ title: "定例活動", starts_at: "2026-10-05T16:20", ends_at: "2026-10-05T19:30", department_id: "finance" })) form.set(key, value);
  assert.equal(parseActivity(form)?.starts_at, "2026-10-05T07:20:00.000Z");
  form.set("ends_at", "2026-10-05T16:20"); assert.equal(parseActivity(form), null);
  form.set("starts_at", "2026-02-30T16:20"); form.set("ends_at", "2026-03-03T19:30"); assert.equal(parseActivity(form), null);
});
test("出席受付は開始を含み、終了を含まない。中止を優先する", () => {
  const a = { cancelled: false, starts_at: "2026-10-05T07:00:00Z", ends_at: "2026-10-05T09:00:00Z" };
  assert.equal(attendanceState(a, Date.parse(a.starts_at) - 1), "受付前");
  assert.equal(attendanceState(a, Date.parse(a.starts_at)), "出席受付中");
  assert.equal(attendanceState(a, Date.parse(a.ends_at)), "受付終了");
  assert.equal(attendanceState({ ...a, cancelled: true }, Date.parse(a.starts_at)), "中止");
});
