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
  stagingOrigin(env.APP_ORIGIN);
  if (![undefined, "0", "1"].includes(env.CONTACT_STAGING_ENABLED)) throw new Error("Invalid contact switch");
  if (env.CONTACT_STAGING_ENABLED === "1" && !contactRuntime(env, "staging")) throw new Error("Contact staging configuration incomplete");
  return config;
}
if (import.meta.main) {
  try { checkStaging(process.env); console.log("Staging configuration is valid. No connections made or credentials printed."); }
  catch { console.error("共有検証の設定が不足または不正です。.env.staging.exampleと.env.contact-staging.exampleを確認してください。"); process.exitCode = 1; }
}
