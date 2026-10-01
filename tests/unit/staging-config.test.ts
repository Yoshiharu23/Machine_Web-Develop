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
    { environment: undefined }, { environment: "production" }, { projectRef: undefined }, { projectRef: "differentprojectrefxx" },
    { url: "http://127.0.0.1:54321" }, { url: `http://${ref}.supabase.co` }, { url: `${config.url}.evil.test` },
    { url: `${config.url}/rest/v1` }, { url: `${config.url}/?x=1` }, { url: `https://user:password@${ref}.supabase.co` },
    { publishableKey: "sb_secret_must_not_be_public" },
  ]) assert.throws(() => readSupabasePublicConfig({ ...config, ...patch }));
  // ローカル管理CLIが使う純粋関数の既定値は常にlocal。プロセス環境からstagingを推測しない。
  assert.throws(() => readSupabasePublicConfig({ url: config.url, publishableKey: config.publishableKey }));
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
    APP_ORIGIN: "https://machine-web-staging.onrender.com" };
  assert.equal(checkStaging(env).url, config.url);
  for (const key of Object.keys(env)) assert.throws(() => checkStaging({ ...env, [key]: undefined }));
});
