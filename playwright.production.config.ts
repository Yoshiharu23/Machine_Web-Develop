import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
import { productionSmokeEnv } from "./tests/fixtures/production-environment";

export default defineConfig(base, {
  testDir: "./tests/production-e2e",
  use: { ...base.use, baseURL: "http://127.0.0.1:3107", trace: "off", screenshot: "off", video: "off" },
  webServer: {
    command: "npm run check:production && npm run start -- --hostname 127.0.0.1 --port 3107",
    url: "http://127.0.0.1:3107/login", reuseExistingServer: false, timeout: 30_000,
    env: productionSmokeEnv,
  },
});
