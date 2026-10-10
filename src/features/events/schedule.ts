import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

export async function publicSchedule(past: boolean, page: number) {
  try {
    const { url, publishableKey } = getSupabasePublicConfig();
    // 公開ページではログインCookieを渡さず、専用RPCの公開フィールドだけを取得する。
    const client = createClient<Database>(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
    const { data, error } = await client.rpc("public_activity_schedule", { past, page_number: page }).abortSignal(AbortSignal.timeout(10_000));
    return error ? null : data;
  } catch { return null; }
}
