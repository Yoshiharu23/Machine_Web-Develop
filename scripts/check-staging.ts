import { slackDmConfig } from "../src/features/contact-slack/dm-config.ts";
import { slackContactConfig } from "../src/features/contact-slack/config.ts";
import { contactRuntime } from "../src/features/contact/runtime-config.ts";
import { readSupabasePublicConfig } from "../src/lib/supabase/config.ts";
import { stagingOrigin } from "../src/lib/auth/validation.ts";

// 配置先から渡された設定のみ検証する。ローカル.envや管理用キーを読み込まない。
export function checkStaging(env: Record<string, string | undefined>) {
  if (env.NEXT_PUBLIC_APP_ENV !== "staging") throw new Error("NEXT_PUBLIC_APP_ENV must be staging");
  const config = readSupabasePublicConfig({
    environment: env.NEXT_PUBLIC_APP_ENV, projectRef: env.NEXT_PUBLIC_SUPABASE_PROJECT_REF,
    url: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!env.SUPABASE_SERVICE_ROLE_KEY?.trim()) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required for Drive cache sync and search");
  stagingOrigin(env.APP_ORIGIN);
  if (![undefined, "0", "1"].includes(env.CONTACT_STAGING_ENABLED)) throw new Error("Invalid contact switch");
  if (env.CONTACT_STAGING_ENABLED === "1" && !contactRuntime(env, "staging")) throw new Error("Contact staging configuration incomplete");
  if (![undefined, "0", "1"].includes(env.CONTACT_SLACK_ENABLED)) throw new Error("Invalid Slack contact switch");
  if (env.CONTACT_SLACK_ENABLED === "1" && !slackContactConfig(env)) throw new Error("Slack contact configuration incomplete");
  if (![undefined, "0", "1"].includes(env.CONTACT_SLACK_DM_ENABLED)) throw new Error("Invalid Slack DM switch");
  if (env.CONTACT_SLACK_DM_ENABLED === "1") {
    if (!slackDmConfig(env)) throw new Error("Slack DM configuration incomplete");
    if ([env.CONTACT_SLACK_ENABLED, env.CONTACT_STAGING_ENABLED, env.CONTACT_LOCAL_ENABLED, env.CONTACT_SLACK_DELIVERY_ENABLED].includes("1")) throw new Error("Disable automated contact before enabling Slack DM");
  }
  return config;
}
if (import.meta.main) {
  try { checkStaging(process.env); console.log("Staging configuration is valid. No connections made or credentials printed."); }
  catch { console.error("共有検証の設定が不足または不正です。.env.staging.exampleと、利用する問い合わせ方式の設定例を確認してください。"); process.exitCode = 1; }
}
