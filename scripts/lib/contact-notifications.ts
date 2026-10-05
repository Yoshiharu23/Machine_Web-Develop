import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database.ts";
export type ContactJob = { id: string; thread_id: string; kind: "intake" | "requester_reply" | "staff_reply"; lease_token: string; recipient: string | null };
export type ContactNotification = { channel: "mail" | "slack"; recipient: string | null; text: string };
export type ContactLinks = { requester: string; staff: string };
export const localContactLinks: ContactLinks = { requester: "http://127.0.0.1:3102/contact/local", staff: "http://127.0.0.1:3102/contact/staff" };
export function contactNotification(job: ContactJob, links: ContactLinks = localContactLinks): ContactNotification {
  const staff = job.kind !== "staff_reply";
  return { channel: staff ? "slack" : "mail", recipient: staff ? null : job.recipient,
    text: `受付番号：${job.thread_id}\n${staff ? links.staff : links.requester}#${job.thread_id}` };
}
export async function dispatchContactEvents(db: SupabaseClient<Database>, deliver: (job: ContactJob, notification: ContactNotification) => Promise<void>, targetEvents?: string[], links: ContactLinks = localContactLinks) {
  const claimed = await db.rpc("claim_contact_events", { batch_size: 10, ...(targetEvents ? { target_events: targetEvents } : {}) });
  if (claimed.error) throw new Error("通知待ちデータを取得できませんでした。");
  const result = { sent: 0, failed: 0, unconfirmed: 0 };
  for (const job of claimed.data as ContactJob[]) {
    let delivered = false;
    try { await deliver(job, contactNotification(job, links)); delivered = true; } catch { /* 生の配送エラーに宛先・秘密値が含まれる可能性があるため保存しない。 */ }
    const done = await db.rpc("finish_contact_event", { event_id: job.id, token: job.lease_token, delivered });
    if (done.error || !done.data) result.unconfirmed++;
    else if (delivered) result.sent++;
    else result.failed++;
  }
  return result;
}
