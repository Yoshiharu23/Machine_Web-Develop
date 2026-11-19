import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { readSupabasePublicConfig } from "../../src/lib/supabase/config.ts";
import type { Database } from "../../src/types/database.ts";

export const cli = resolve(`node_modules/.bin/supabase${process.platform === "win32" ? ".cmd" : ""}`);

export function readLocalStatus() {
  // .envやremoteのproject-refは入力にしない。起動中のローカルCLIからのみ取得。
  let status;
  try {
    status = JSON.parse(execFileSync(cli, ["status", "--output", "json"], { encoding: "utf8", shell: process.platform === "win32", stdio: ["ignore", "pipe", "pipe"] }));
  } catch {
    throw new Error("ローカルSupabaseの状態を取得できません。Dockerを起動しnpm run db:startを実行してください。");
  }
  const publishableKey = status.PUBLISHABLE_KEY || status.ANON_KEY;
  if (typeof status.API_URL !== "string" || typeof publishableKey !== "string") {
    throw new Error("ローカルSupabaseの公開設定を取得できません。npm run db:startを実行してからnpm run db:resetを再実行してください。");
  }
  const config = readSupabasePublicConfig({ url: status.API_URL, publishableKey });
  if (typeof status.SERVICE_ROLE_KEY !== "string" || !status.SERVICE_ROLE_KEY) {
    throw new Error("ローカル管理用キーを取得できません。CLIのバージョンと状態を確認してください。");
  }
  return { ...config, serviceRoleKey: status.SERVICE_ROLE_KEY as string };
}

export function localClients() {
  const { url, publishableKey, serviceRoleKey } = readLocalStatus();
  const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
  return {
    admin: createClient<Database>(url, serviceRoleKey, options),
    publicClient: () => createClient<Database>(url, publishableKey, options),
  };
}
