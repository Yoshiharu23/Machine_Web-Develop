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
  return config;
}
if (import.meta.main) {
  try { checkStaging(process.env); console.log("Staging public configuration is valid. No credentials printed."); }
  catch { console.error("共有検証の設定が不足または不正です。.env.staging.exampleを確認してください。"); process.exitCode = 1; }
}
