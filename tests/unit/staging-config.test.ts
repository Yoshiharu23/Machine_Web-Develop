import assert from "node:assert/strict";
import { test } from "node:test";
import { readSupabasePublicConfig } from "../../src/lib/supabase/config.ts";
import { callbackOrigin } from "../../src/lib/auth/validation.ts";
import { checkStaging } from "../../scripts/check-staging.ts";

const ref = "abcdefghijklmnopqrst";
const config = { environment: "staging", projectRef: ref, url: `https://${ref}.supabase.co`, publishableKey: "sb_publishable_test_key" };
test("共有検証は明示したproject refだけを受け入れ、ローカルと分離する", () => {
  assert.equal(readSupabasePublicConfig(config).url, config.url);
  for (const patch of [
    { environment: "production" }, { projectRef: undefined }, { projectRef: "differentprojectrefxx" },
    { url: "http://127.0.0.1:54321" }, { url: `http://${ref}.supabase.co` }, { url: `${config.url}.evil.test` },
    { url: `${config.url}/rest/v1` }, { url: `${config.url}/?x=1` }, { url: `https://user:password@${ref}.supabase.co` },
    { publishableKey: "sb_secret_must_not_be_public" },
  ]) assert.throws(() => readSupabasePublicConfig({ ...config, ...patch }));
  // 環境を省略した場合もlocalだが、クラウド接続にはproject refを明示する。
  assert.throws(() => readSupabasePublicConfig({ url: config.url, publishableKey: config.publishableKey }));
});
test("ローカルアプリは指定したクラウドSupabaseへ接続できる", () => {
  assert.equal(readSupabasePublicConfig({
    environment: "local", projectRef: ref, url: config.url, publishableKey: config.publishableKey,
  }).url, config.url);
  assert.throws(() => readSupabasePublicConfig({
    environment: "local", projectRef: "differentprojectrefxx", url: config.url, publishableKey: config.publishableKey,
  }));
});
test("共有検証の認証戻り先は固定HTTPS Originだけを許可する", () => {
  const appOrigin = "https://machine-web-staging.onrender.com";
  assert.equal(callbackOrigin(appOrigin, { environment: "staging", appOrigin }), appOrigin);
  for (const origin of [null, "http://localhost:3000", `${appOrigin}.evil.test`, `${appOrigin}/`, "https://another.onrender.com"]) {
    assert.throws(() => callbackOrigin(origin, { environment: "staging", appOrigin }));
  }
  for (const invalid of [undefined, "", "http://example.test", `${appOrigin}/`, `${appOrigin}/auth/callback`, "https://*.onrender.com", "https://user:password@example.test", "https://localhost", "https://127.0.0.1"]) {
    assert.throws(() => callbackOrigin(appOrigin, { environment: "staging", appOrigin: invalid }));
  }
  assert.equal(callbackOrigin("http://127.0.0.1:3100", { environment: "local", appOrigin: undefined }), "http://127.0.0.1:3100");
  assert.throws(() => callbackOrigin(appOrigin, { environment: "production", appOrigin }));
});
test("配置前チェックはDB・アプリ設定の不足と不一致を拒否する", () => {
  const env = { NEXT_PUBLIC_APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_PROJECT_REF: ref,
    NEXT_PUBLIC_SUPABASE_URL: config.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.publishableKey,
    SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_key",
    APP_ORIGIN: "https://machine-web-staging.onrender.com" };
  assert.equal(checkStaging(env).url, config.url);
  for (const key of Object.keys(env)) assert.throws(() => checkStaging({ ...env, [key]: undefined }));
});

test("問い合わせの有効化時は専用設定も配置前に検証し、無効時は既存会員機能を妨げない", () => {
  const base = { NEXT_PUBLIC_APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_PROJECT_REF: ref,
    NEXT_PUBLIC_SUPABASE_URL: config.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.publishableKey,
    SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_key",
    APP_ORIGIN: "https://machine-web-staging.onrender.com" };
  assert.equal(checkStaging({ ...base, CONTACT_STAGING_ENABLED: "0" }).url, config.url);
  assert.throws(() => checkStaging({ ...base, CONTACT_STAGING_ENABLED: "true" }));
  assert.throws(() => checkStaging({ ...base, CONTACT_STAGING_ENABLED: "1" }));
  const enabled = { ...base, CONTACT_STAGING_ENABLED: "1", CONTACT_STAGING_SECRET_KEY: "sb_secret_fake",
    CONTACT_CODE_SECRET: "a".repeat(64), CONTACT_STAGING_ALLOWED_EMAILS: "tester@example.test",
    CONTACT_RESEND_API_KEY: "re_fake", CONTACT_MAIL_FROM: "contact@example.test" };
  assert.equal(checkStaging(enabled).url, config.url);
  for (const key of ["CONTACT_STAGING_SECRET_KEY", "CONTACT_CODE_SECRET", "CONTACT_STAGING_ALLOWED_EMAILS", "CONTACT_RESEND_API_KEY", "CONTACT_MAIL_FROM"]) {
    assert.throws(() => checkStaging({ ...enabled, [key]: undefined }));
  }
});


test("Slack受付の有効化時は設定不足を配置前に拒否し、停止中は秘密値を要求しない", () => {
  const base = { NEXT_PUBLIC_APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_PROJECT_REF: ref,
    NEXT_PUBLIC_SUPABASE_URL: config.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: config.publishableKey,
    SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_key",
    APP_ORIGIN: "https://machine-web-staging.onrender.com" };
  assert.equal(checkStaging({ ...base, CONTACT_SLACK_ENABLED: "0" }).url, config.url);
  assert.throws(() => checkStaging({ ...base, CONTACT_SLACK_ENABLED: "true" }));
  assert.throws(() => checkStaging({ ...base, CONTACT_SLACK_ENABLED: "1" }));
  const enabled = { ...base, CONTACT_SLACK_ENABLED: "1", CONTACT_SLACK_DB_KEY: "sb_secret_fake",
    CONTACT_SLACK_TEAM_ID: "TTEST00001", CONTACT_SLACK_APP_ID: "ATEST00001",
    CONTACT_SLACK_INVITE_URL: "https://join.slack.com/t/example/shared_invite/zt-fake",
    CONTACT_SLACK_SIGNING_SECRET: "a".repeat(32), CONTACT_SLACK_CLAIM_SECRET: "b".repeat(64),
    CONTACT_SLACK_BOT_TOKEN: "xoxb-fake", CONTACT_SLACK_STAFF_IDS: "USTAFF001" };
  assert.equal(checkStaging(enabled).url, config.url);
  assert.equal(checkStaging({ ...enabled, CONTACT_SLACK_INVITE_URL: "https://join.slack.com/t/example/shared_invite/zt-fake_abc~def.xyz" }).url, config.url);
  for (const suffix of ["?redirect=https://evil.test", "#fragment", "/extra", "%2Fextra"]) {
    assert.throws(() => checkStaging({ ...enabled, CONTACT_SLACK_INVITE_URL: enabled.CONTACT_SLACK_INVITE_URL + suffix }));
  }
  for (const key of Object.keys(enabled).filter(k => k.startsWith("CONTACT_SLACK_") && k !== "CONTACT_SLACK_ENABLED")) {
    assert.throws(() => checkStaging({ ...enabled, [key]: undefined }), `Missing ${key}`);
  }
  for (const patch of [{ CONTACT_SLACK_INVITE_URL: "https://evil.test/invite" }, { CONTACT_SLACK_STAFF_IDS: "" }, { CONTACT_SLACK_DB_KEY: "sb_publishable_fake" }, { CONTACT_STAGING_ENABLED: "1" }]) {
    assert.throws(() => checkStaging({ ...enabled, ...patch }));
  }
});
