import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/contact-slack", reporter: "list", workers: 1,
  use: { baseURL: "http://127.0.0.1:3103", trace: "off" },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }, { name: "mobile", use: { ...devices["Pixel 7"] } }],
  webServer: { command: "node scripts/contact-slack-dev.ts", url: "http://127.0.0.1:3103/contact", reuseExistingServer: false, timeout: 60000 },
});
