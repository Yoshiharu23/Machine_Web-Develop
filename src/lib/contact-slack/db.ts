import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { SlackContactConfig } from "@/features/contact-slack/config";
export function slackContactDb(config: SlackContactConfig) {
  return createClient<Database>(config.dbUrl, config.dbKey, { auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, init) => fetch(url, { ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(1800) }) } });
}
