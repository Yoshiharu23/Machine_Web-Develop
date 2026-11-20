import { spawnSync } from "node:child_process";
import { productionSmokeEnv } from "../tests/fixtures/production-environment.ts";
import { checkProduction } from "./check-production.ts";

// 本番キーは使わず、build時とstart時の公開設定を揃える。
checkProduction(productionSmokeEnv);
for (const args of [["node_modules/next/dist/bin/next", "build"], ["node_modules/@playwright/test/cli.js", "test", "--config", "playwright.production.config.ts"]]) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit", env: { ...process.env, ...productionSmokeEnv } });
  if (result.error || result.status !== 0) { process.exitCode = result.status || 1; break; }
}
