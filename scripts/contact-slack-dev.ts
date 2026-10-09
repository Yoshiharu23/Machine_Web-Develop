import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readLocalStatus } from "./lib/local-supabase.ts";
const config = readLocalStatus();
const child = spawn("npm", ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", "3103"], {
  stdio: "inherit", env: { ...process.env, CONTACT_SLACK_ENABLED: "1", NEXT_PUBLIC_APP_ENV: "local", APP_ORIGIN: "http://127.0.0.1:3103",
    NEXT_PUBLIC_SUPABASE_URL: config.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.publishableKey, CONTACT_SLACK_DB_KEY: config.serviceRoleKey,
    CONTACT_SLACK_INVITE_URL: "https://join.slack.com/t/contact-example/shared_invite/zt-fake", CONTACT_SLACK_TEAM_ID: "TTEST00001", CONTACT_SLACK_APP_ID: "ATEST00001",
    CONTACT_SLACK_SIGNING_SECRET: "a".repeat(32), CONTACT_SLACK_CLAIM_SECRET: randomBytes(32).toString("hex"), CONTACT_SLACK_BOT_TOKEN: "xoxb-fake", CONTACT_SLACK_STAFF_IDS: "USTAFF001" },
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
child.on("exit", code => { process.exitCode = code ?? 1; });
