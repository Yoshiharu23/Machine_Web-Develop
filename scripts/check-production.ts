import { readSupabasePublicConfig } from "../src/lib/supabase/config.ts";
import { productionOrigin } from "../src/lib/deployment/production.ts";
import { slackDmConfig } from "../src/features/contact-slack/dm-config.ts";

// ネットワーク接続・.envの読み込みは行わない。キーの署名・有効性はSupabaseが検証する。
function checkServerKey(key: string | undefined, projectRef: string | undefined) {
  if (!key || key !== key.trim()) throw new Error("Invalid server key");
  if (/^sb_secret_[A-Za-z0-9_-]{20,}$/.test(key)) return;
  try {
    const parts = key.split(".");
    if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) throw new Error();
    const claims = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (claims.role !== "service_role" || claims.ref !== projectRef) throw new Error();
  } catch { throw new Error("Invalid server key"); }
}

export function checkProduction(env: Record<string, string | undefined>) {
  if (env.NODE_ENV !== "production" || env.NEXT_PUBLIC_APP_ENV !== "production") throw new Error("Production environment required");
  if (env.APP_ORIGIN !== productionOrigin) throw new Error("Invalid production origin");
  const config = readSupabasePublicConfig({
    environment: env.NEXT_PUBLIC_APP_ENV, projectRef: env.NEXT_PUBLIC_SUPABASE_PROJECT_REF,
    url: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  checkServerKey(env.SUPABASE_SERVICE_ROLE_KEY, env.NEXT_PUBLIC_SUPABASE_PROJECT_REF);
  // legacy anon JWTは接続先の取り違えも検出。opaqueな新キーの所属は実接続で確認する。
  if (!config.publishableKey.startsWith("sb_publishable_")) {
    const claims = JSON.parse(Buffer.from(config.publishableKey.split(".")[1], "base64url").toString("utf8"));
    if (claims.ref !== env.NEXT_PUBLIC_SUPABASE_PROJECT_REF) throw new Error("Public key project mismatch");
  }
  for (const key of ["CONTACT_LOCAL_ENABLED", "CONTACT_STAGING_ENABLED", "CONTACT_SLACK_ENABLED", "CONTACT_SLACK_DELIVERY_ENABLED"]) {
    if (env[key] !== undefined && env[key] !== "0") throw new Error("Test contact must be disabled in production");
  }
  if (![undefined, "0", "1"].includes(env.CONTACT_SLACK_DM_ENABLED)) throw new Error("Invalid Slack DM switch");
  if (env.CONTACT_SLACK_DM_ENABLED === "1" && !slackDmConfig(env)) throw new Error("Slack DM configuration incomplete");

  // Driveは未設定なら後から有効化できる。不完全設定と他の秘密値と同じstateは拒否する。
  const driveKeys = ["GOOGLE_DRIVE_CLIENT_ID", "GOOGLE_DRIVE_CLIENT_SECRET", "GOOGLE_DRIVE_OAUTH_STATE_SECRET", "GOOGLE_DRIVE_SHARED_DRIVE_ID", "GOOGLE_DRIVE_FOLDER_ID"];
  if (driveKeys.some(key => Boolean(env[key]))) {
    if (driveKeys.some(key => !env[key] || env[key] !== env[key]?.trim())) throw new Error("Drive configuration incomplete");
    if (!/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(env.GOOGLE_DRIVE_CLIENT_ID!)) throw new Error("Invalid Drive client");
    for (const key of ["GOOGLE_DRIVE_SHARED_DRIVE_ID", "GOOGLE_DRIVE_FOLDER_ID"]) {
      if (!/^[A-Za-z0-9_-]+$/.test(env[key]!)) throw new Error("Invalid Drive target");
    }
    const state = env.GOOGLE_DRIVE_OAUTH_STATE_SECRET!;
    if (!/^[A-Za-z0-9+/_-]{43,}={0,2}$/.test(state) || Buffer.from(state, "base64").length < 32
      || state === env.GOOGLE_DRIVE_CLIENT_SECRET || state === env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Invalid Drive state secret");
  }
  return config;
}

if (import.meta.main) {
  try {
    checkProduction(process.env);
    console.log("Production configuration is valid. No connections made or credentials printed.");
  } catch {
    console.error("本番設定が不足または不正です。.env.production.exampleとdocs/production-environment.mdを確認してください。");
    process.exitCode = 1;
  }
}
