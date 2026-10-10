import assert from "node:assert/strict";
import { test } from "node:test";
import { parseActivity, attendanceState, localDateTime, eventDate } from "../../src/features/events/validation.ts";
test("活動日時は日本時間として検証し、曖昧な日付と終了逆転を拒否する", () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ title: "定例活動", starts_at: "2026-10-05T16:20", ends_at: "2026-10-05T19:30", department_id: "finance" })) form.set(key, value);
  assert.equal(parseActivity(form)?.starts_at, "2026-10-05T07:20:00.000Z");
  form.set("ends_at", "2026-10-05T16:20"); assert.equal(parseActivity(form), null);
  form.set("starts_at", "2026-02-30T16:20"); form.set("ends_at", "2026-03-03T19:30"); assert.equal(parseActivity(form), null);
});
test("JSTの日付境界と公開範囲を検証する", () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({ title: "深夜活動", starts_at: "2026-10-10T23:59", ends_at: "2026-10-11T00:01" })) form.set(key, value);
  const result = parseActivity(form)!;
  assert.equal(result.visibility, "members");
  assert.equal(result.ends_at, "2026-10-10T15:01:00.000Z");
  assert.equal(localDateTime(result.ends_at), "2026-10-11T00:01");
  assert.match(eventDate(result.ends_at), /10月11日/);
  form.set("visibility", "public"); assert.equal(parseActivity(form)?.visibility, "public");
  form.set("visibility", "everyone"); assert.equal(parseActivity(form), null);
  form.set("visibility", "members"); form.set("starts_at", "2026-10-10T24:00"); assert.equal(parseActivity(form), null);
});
test("出席受付は開始を含み、終了を含まない。中止を優先する", () => {
  const a = { cancelled: false, starts_at: "2026-10-05T07:00:00Z", ends_at: "2026-10-05T09:00:00Z" };
  assert.equal(attendanceState(a, Date.parse(a.starts_at) - 1), "受付前");
  assert.equal(attendanceState(a, Date.parse(a.starts_at)), "出席受付中");
  assert.equal(attendanceState(a, Date.parse(a.ends_at)), "受付終了");
  assert.equal(attendanceState({ ...a, cancelled: true }, Date.parse(a.starts_at)), "中止");
});
