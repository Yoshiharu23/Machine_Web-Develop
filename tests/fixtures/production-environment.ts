// 公開refと架空キー・署名。実キーを使わず未認証の入口だけを検証し、メール送信は行わない。
import { productionProjectRef } from "../../src/lib/deployment/production.ts";
const ref = productionProjectRef;
export const productionSmokeEnv = {
  NODE_ENV: "production", NEXT_PUBLIC_APP_ENV: "production", NEXT_TELEMETRY_DISABLED: "1",
  APP_ORIGIN: "https://ritsmceconomics.com", NEXT_PUBLIC_SUPABASE_PROJECT_REF: ref,
  NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_production_smoke_only",
  SUPABASE_SERVICE_ROLE_KEY: `e30.${Buffer.from(JSON.stringify({ role: "service_role", ref })).toString("base64url")}.signature`,
  CONTACT_SLACK_DM_ENABLED: "1", CONTACT_SLACK_INVITE_URL: "https://join.slack.com/t/example/shared_invite/zt-smoke",
  CONTACT_SLACK_TEAM_ID: "TEXAMPLE01", CONTACT_SLACK_DM_USER_ID: "UEXAMPLE1", CONTACT_SLACK_DM_NAME: "本番検証非公開担当者",
  CONTACT_LOCAL_ENABLED: "0", CONTACT_STAGING_ENABLED: "0", CONTACT_SLACK_ENABLED: "0", CONTACT_SLACK_DELIVERY_ENABLED: "0",
  GOOGLE_DRIVE_CLIENT_ID: "", GOOGLE_DRIVE_CLIENT_SECRET: "", GOOGLE_DRIVE_OAUTH_STATE_SECRET: "", GOOGLE_DRIVE_SHARED_DRIVE_ID: "", GOOGLE_DRIVE_FOLDER_ID: "",
} as const;
