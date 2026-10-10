import type { Activity, ActivityInput } from "../../types/database.ts";
export const validActivityId = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function localDateTime(v: string) { return new Date(Date.parse(v) + 9 * 3600000).toISOString().slice(0, 16); }
export function parseActivity(form: FormData): (ActivityInput & { visibility: "members" | "public" }) | null {
  const text = (key: string) => String(form.get(key) ?? "").trim();
  const title = text("title"), description = text("description"), location = text("location"), department_id = text("department_id") || null;
  const visibility = text("visibility") || "members";
  if (visibility !== "members" && visibility !== "public") return null;
  const start = text("starts_at"), end = text("ends_at");
  if (!title || title.length > 120 || description.length > 2000 || location.length > 200) return null;
  if (department_id && !["finance", "ai-data", "app-development"].includes(department_id)) return null;
  if (![start, end].every((v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))) return null;
  const starts_at = new Date(`${start}:00+09:00`), ends_at = new Date(`${end}:00+09:00`);
  if (![starts_at, ends_at].every((v) => Number.isFinite(v.getTime()))) return null;
  if (localDateTime(starts_at.toISOString()) !== start || localDateTime(ends_at.toISOString()) !== end || ends_at <= starts_at) return null;
  return { visibility, title, description, location, department_id, starts_at: starts_at.toISOString(), ends_at: ends_at.toISOString(), cancelled: form.get("cancelled") === "on" };
}
export function attendanceState(a: Pick<Activity, "cancelled" | "starts_at" | "ends_at">, now = Date.now()) {
  return a.cancelled ? "中止" : now < Date.parse(a.starts_at) ? "受付前" : now >= Date.parse(a.ends_at) ? "受付終了" : "出席受付中";
}
export function eventDate(v: string) { return new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "long", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(v)); }
