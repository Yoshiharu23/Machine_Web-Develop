import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/contact-dm", fullyParallel: true, retries: 0, reporter: "list",
  use: { baseURL: "http://127.0.0.1:3104", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: { command: "npm run start -- --hostname 127.0.0.1 --port 3104", url: "http://127.0.0.1:3104", reuseExistingServer: false,
    env: { CONTACT_SLACK_DM_ENABLED: "1", CONTACT_SLACK_INVITE_URL: "https://join.slack.com/t/example/shared_invite/zt-test~abc",
      CONTACT_SLACK_TEAM_ID: "TEXAMPLE01", CONTACT_SLACK_DM_USER_ID: "UEXAMPLE1", CONTACT_SLACK_DM_NAME: "担当テスト",
      CONTACT_SLACK_ENABLED: "0", CONTACT_STAGING_ENABLED: "0", CONTACT_LOCAL_ENABLED: "0", CONTACT_SLACK_DELIVERY_ENABLED: "0" } },
});
