import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/contact-auth", reporter: "list", workers: 1,
  use: { baseURL: "http://127.0.0.1:3102", trace: "off" },
  projects: [ { name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] } } ],
  webServer: { command: "node scripts/contact-dev.ts", url: "http://127.0.0.1:3102/contact/local", reuseExistingServer: false, timeout: 60_000 },
});
