import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig(base, {
  testDir: "./tests/auth-e2e",
  fullyParallel: false,
  workers: 1,
  // 認証トークン・パスワードをtrace / screenshot / videoに保存しない。
  use: { ...base.use, trace: "off", screenshot: "off", video: "off" },
  timeout: 60_000,
});
