import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createHash, createHmac } from "node:crypto";
import type { Database } from "@/types/database";
import { contactRuntime, type ContactRuntime } from "@/features/contact/runtime-config";
export function contactLocalEnabled() { return Boolean(contactRuntime(process.env, "local")); }
export function contactStagingConfig() { return contactRuntime(process.env, "staging"); }
export function contactStaffConfig() { return contactRuntime(process.env, "local") ?? contactStagingConfig(); }
export function contactAdmin(config: ContactRuntime) {
  return createClient<Database>(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (url, init) => fetch(url, { ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) }) },
  });
}
export const sessionDigest = (token: string) => createHash("sha256").update(token).digest("hex");
export const codeDigest = (challenge: string, code: string, secret: string) => createHmac("sha256", secret).update(`${challenge}:${code}`).digest("hex");
