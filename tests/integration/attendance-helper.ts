import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database.ts";
// 既存の出席回帰テストでは、同じフォーム送信の再試行を同じIDで再現する。
const requests = new WeakMap<SupabaseClient<Database>, Map<string, string>>();
export async function recordAttendance(client: SupabaseClient<Database>, target: string) {
  if (!requests.has(client)) requests.set(client, new Map());
  const ids = requests.get(client)!;
  if (!ids.has(target)) ids.set(target, randomUUID());
  const { data } = await client.auth.getUser();
  const result = await client.rpc("change_attendance", { target, subject: data.user?.id ?? "00000000-0000-0000-0000-000000000000", request_id: ids.get(target)!, expected_revision: 0, operation: "attend" });
  return { ...result, data: result.data?.attended_at ?? null };
}
