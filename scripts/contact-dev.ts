import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readLocalStatus } from "./lib/local-supabase.ts";
const config = readLocalStatus();
// キーは子プロセス環境だけへ渡し、ファイルや標準出力に出さない。
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "3102"], {
  stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CONTACT_LOCAL_ENABLED: "1", NEXT_PUBLIC_APP_ENV: "local",
    NEXT_PUBLIC_SUPABASE_URL: config.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.publishableKey,
    CONTACT_LOCAL_KEY: config.serviceRoleKey, CONTACT_CODE_SECRET: randomBytes(32).toString("hex") },
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
child.on("exit", code => { process.exitCode = code ?? 1; });
