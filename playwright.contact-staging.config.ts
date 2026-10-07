import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/contact-staging", reporter: "list", workers: 1,
  use: { baseURL: "http://127.0.0.1:3104", trace: "off" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] } }],
  // 接続不能な架空設定。DB/実メールへ進む操作は行わない。
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3104", url: "http://127.0.0.1:3104/contact/conversation", reuseExistingServer: false,
    env: {
      CONTACT_STAGING_ENABLED: "1", NEXT_PUBLIC_APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_PROJECT_REF: "a".repeat(20),
      NEXT_PUBLIC_SUPABASE_URL: `https://${"a".repeat(20)}.supabase.co`, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fake",
      CONTACT_STAGING_SECRET_KEY: "sb_secret_fake", APP_ORIGIN: "https://staging.example.test", CONTACT_CODE_SECRET: "a".repeat(64),
      CONTACT_STAGING_ALLOWED_EMAILS: "tester@example.test", CONTACT_MAIL_FROM: "contact@example.test", CONTACT_RESEND_API_KEY: "re_fake",
    },
  },
});
