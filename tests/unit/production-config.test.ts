import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { checkProduction } from "../../scripts/check-production.ts";
import { readSupabasePublicConfig } from "../../src/lib/supabase/config.ts";
import { callbackOrigin } from "../../src/lib/auth/validation.ts";
import { productionOrigin, productionProjectRef, stagingProjectRef } from "../../src/lib/deployment/production.ts";
import { slackDmConfig } from "../../src/features/contact-slack/dm-config.ts";
import { contactRuntime } from "../../src/features/contact/runtime-config.ts";
import { slackContactConfig } from "../../src/features/contact-slack/config.ts";

const ref = productionProjectRef;
const jwt = (role: string, project = ref) => `e30.${Buffer.from(JSON.stringify({ role, ref: project })).toString("base64url")}.signature`;
const base = {
  NODE_ENV: "production", NEXT_PUBLIC_APP_ENV: "production", APP_ORIGIN: productionOrigin,
  NEXT_PUBLIC_SUPABASE_PROJECT_REF: ref, NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_production_test_only",
  SUPABASE_SERVICE_ROLE_KEY: jwt("service_role"),
} as const;

test("本番は指定された独立DBを受け入れ、検証DB・ローカル・異なるURLを拒否する", () => {
  assert.equal(checkProduction(base).url, base.NEXT_PUBLIC_SUPABASE_URL);
  const config = { environment: "production", projectRef: ref, url: base.NEXT_PUBLIC_SUPABASE_URL, publishableKey: base.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
  assert.equal(readSupabasePublicConfig(config).url, config.url);
  for (const patch of [
    { projectRef: stagingProjectRef, url: `https://${stagingProjectRef}.supabase.co` },
    { projectRef: "abcdefghijklmnopqrst", url: "https://abcdefghijklmnopqrst.supabase.co" },
    { projectRef: undefined }, { projectRef: "differentprojectrefxx" }, { environment: "preview" },
    { url: "http://127.0.0.1:54321" }, { url: `http://${ref}.supabase.co` },
    { url: config.url + ".evil.test" }, { url: config.url + "/rest/v1" },
    { url: config.url + "?x=1" }, { url: config.url + "#x" },
    { url: `https://user:pass@${ref}.supabase.co` },
    { publishableKey: "sb_secret_do_not_expose" }, { publishableKey: jwt("service_role") },
  ]) assert.throws(() => readSupabasePublicConfig({ ...config, ...patch }));
});

test("本番認証は固定ドメインだけを許可し検証・preview・Host由来の戻り先を拒否する", () => {
  const config = { environment: "production", appOrigin: productionOrigin };
  assert.equal(productionOrigin, "https://ritsmceconomics.com");
  assert.equal(callbackOrigin(productionOrigin, config), productionOrigin);
  for (const oldOrigin of ["https://mceconomics.com", "https://ritseconomics.com"]) {
    assert.throws(() => callbackOrigin(oldOrigin, config));
    assert.throws(() => callbackOrigin(productionOrigin, { ...config, appOrigin: oldOrigin }));
    assert.throws(() => checkProduction({ ...base, APP_ORIGIN: oldOrigin }));
  }
  for (const origin of [null, "http://localhost:3000", "https://machine-web-staging.onrender.com", "https://machine-web-production.onrender.com", "https://www.ritsmceconomics.com", productionOrigin + "/", productionOrigin + ".evil.test", "http://ritsmceconomics.com", productionOrigin + ":443"]) {
    assert.throws(() => callbackOrigin(origin, config));
  }
  for (const appOrigin of [undefined, "", productionOrigin + "/", "https://evil.test", "https://*.ritsmceconomics.com"]) {
    assert.throws(() => callbackOrigin(productionOrigin, { ...config, appOrigin }));
  }
});

test("本番チェックは必須値欠落・環境取り違え・キーの役割やproject ref不一致を拒否する", () => {
  for (const key of Object.keys(base)) assert.throws(() => checkProduction({ ...base, [key]: undefined }));
  for (const patch of [
    { NODE_ENV: "development" }, { NEXT_PUBLIC_APP_ENV: "staging" }, { APP_ORIGIN: "https://example.test" },
    { NEXT_PUBLIC_SUPABASE_PROJECT_REF: stagingProjectRef, NEXT_PUBLIC_SUPABASE_URL: `https://${stagingProjectRef}.supabase.co` },
    { SUPABASE_SERVICE_ROLE_KEY: "SUPABASE_SERVICE_ROLE_KEY" }, { SUPABASE_SERVICE_ROLE_KEY: base.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
    { SUPABASE_SERVICE_ROLE_KEY: jwt("anon") }, { SUPABASE_SERVICE_ROLE_KEY: jwt("service_role", stagingProjectRef) },
    { SUPABASE_SERVICE_ROLE_KEY: " " + base.SUPABASE_SERVICE_ROLE_KEY },
    { NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("anon", stagingProjectRef) },
  ]) assert.throws(() => checkProduction({ ...base, ...patch }));
  assert.doesNotThrow(() => checkProduction({ ...base, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("anon") }));
  assert.doesNotThrow(() => checkProduction({ ...base, SUPABASE_SERVICE_ROLE_KEY: "sb_secret_" + "x".repeat(32) }));
});

test("本番のSlack DM案内は名前を公開せず、検証用の自動受付は起動前に拒否する", () => {
  const dm = { ...base, CONTACT_SLACK_DM_ENABLED: "1", CONTACT_SLACK_INVITE_URL: "https://join.slack.com/t/example/shared_invite/zt-test",
    CONTACT_SLACK_TEAM_ID: "TEXAMPLE01", CONTACT_SLACK_DM_USER_ID: "UEXAMPLE1", CONTACT_SLACK_DM_NAME: "非公開氏名" };
  assert.doesNotThrow(() => checkProduction(dm));
  assert.equal(slackDmConfig(dm)?.profileUrl, "https://example.slack.com/team/UEXAMPLE1");
  assert.equal(JSON.stringify(slackDmConfig(dm)).includes("非公開氏名"), false);
  for (const key of ["CONTACT_SLACK_INVITE_URL", "CONTACT_SLACK_TEAM_ID", "CONTACT_SLACK_DM_USER_ID"]) assert.throws(() => checkProduction({ ...dm, [key]: undefined }));
  assert.throws(() => checkProduction({ ...dm, CONTACT_SLACK_INVITE_URL: "https://evil.test" }));
  assert.throws(() => checkProduction({ ...base, CONTACT_SLACK_DM_ENABLED: "true" }));
  for (const key of ["CONTACT_LOCAL_ENABLED", "CONTACT_STAGING_ENABLED", "CONTACT_SLACK_ENABLED", "CONTACT_SLACK_DELIVERY_ENABLED"]) {
    assert.doesNotThrow(() => checkProduction({ ...base, [key]: "0" }));
    for (const value of ["1", "true", ""]) assert.throws(() => checkProduction({ ...base, [key]: value }));
  }
  assert.equal(contactRuntime({ ...base, CONTACT_STAGING_ENABLED: "1" }, "staging"), null);
  assert.equal(slackContactConfig({ ...base, CONTACT_SLACK_ENABLED: "1" }), null);
});

test("Driveは未設定または全設定を許可し、不完全設定・弱いstate秘密値を拒否する", () => {
  const drive = { GOOGLE_DRIVE_CLIENT_ID: "123-test.apps.googleusercontent.com", GOOGLE_DRIVE_CLIENT_SECRET: "test-only-client-secret",
    GOOGLE_DRIVE_OAUTH_STATE_SECRET: Buffer.alloc(32, 7).toString("base64"), GOOGLE_DRIVE_SHARED_DRIVE_ID: "test-drive", GOOGLE_DRIVE_FOLDER_ID: "test-folder" };
  assert.doesNotThrow(() => checkProduction(base));
  assert.doesNotThrow(() => checkProduction({ ...base, ...drive }));
  for (const key of Object.keys(drive)) assert.throws(() => checkProduction({ ...base, ...drive, [key]: "" }));
  for (const patch of [
    { GOOGLE_DRIVE_CLIENT_ID: "https://evil.test" }, { GOOGLE_DRIVE_FOLDER_ID: "https://drive.google.com/folders/id" },
    { GOOGLE_DRIVE_OAUTH_STATE_SECRET: "short" }, { GOOGLE_DRIVE_OAUTH_STATE_SECRET: "!".repeat(64) },
    { GOOGLE_DRIVE_CLIENT_SECRET: drive.GOOGLE_DRIVE_OAUTH_STATE_SECRET },
  ]) assert.throws(() => checkProduction({ ...base, ...drive, ...patch }));
});

test("CLIは成功・失敗を終了コードで返し、失敗した秘密値を出力しない", () => {
  const run = (patch: Record<string, string>) => spawnSync(process.execPath, ["scripts/check-production.ts"], {
    cwd: process.cwd(), encoding: "utf8", env: { ...base, ...patch },
  });
  const ok = run({});
  assert.equal(ok.status, 0, ok.stderr);
  const secret = "DO_NOT_PRINT_THIS_SECRET";
  const bad = run({ SUPABASE_SERVICE_ROLE_KEY: secret });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /本番設定/);
  for (const value of [secret, base.SUPABASE_SERVICE_ROLE_KEY, base.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY]) {
    assert.equal((ok.stdout + ok.stderr + bad.stdout + bad.stderr).includes(value), false);
  }
});
