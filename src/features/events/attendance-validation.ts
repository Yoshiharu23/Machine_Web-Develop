import { validActivityId, localDateTime } from "./validation.ts";
export function parseAttendanceChange(form: FormData) {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const target = text("activity_id"), subject = text("member_id"), request_id = text("request_id"), revision = text("revision"), operation = text("operation");
  if (![target, subject, request_id].every(validActivityId) || !/^(0|[1-9][0-9]{0,8})$/.test(revision) || !["attend", "cancel", "correct"].includes(operation)) return null;
  const reason = text("reason");
  let corrected_at: string | null = null;
  if (operation === "correct") {
    if (!reason || reason.length > 500 || !["present", "absent"].includes(text("state"))) return null;
    if (text("state") === "present") {
      const time = text("attended_at");
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time)) return null;
      const parsed = new Date(`${time}:00+09:00`);
      if (!Number.isFinite(parsed.getTime()) || localDateTime(parsed.toISOString()) !== time) return null;
      corrected_at = parsed.toISOString();
    }
  }
  return { target, subject, request_id, expected_revision: Number(revision), operation: operation as "attend" | "cancel" | "correct", reason: operation === "correct" ? reason : "", corrected_at };
}
