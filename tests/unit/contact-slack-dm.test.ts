import assert from "node:assert/strict";
import { test } from "node:test";
import { slackDmConfig } from "../../src/features/contact-slack/dm-config.ts";
import { slackContactConfig } from "../../src/features/contact-slack/config.ts";
import { contactRuntime } from "../../src/features/contact/runtime-config.ts";
import { checkStaging } from "../../scripts/check-staging.ts";
const dm = { CONTACT_SLACK_DM_ENABLED: "1", CONTACT_SLACK_INVITE_URL: "https://join.slack.com/t/example/shared_invite/zt-test~abc",
  CONTACT_SLACK_TEAM_ID: "TEXAMPLE01", CONTACT_SLACK_DM_USER_ID: "UEXAMPLE1" };
test("DM案内はDBやBotの秘密値なしで設定できる", () => {
  assert.equal(slackDmConfig(dm)?.dmUrl, "slack://user?team=TEXAMPLE01&id=UEXAMPLE1");
  assert.equal(slackDmConfig({ ...dm, CONTACT_SLACK_DM_ENABLED: "0" }), null);
  for (const key of Object.keys(dm)) assert.equal(slackDmConfig({ ...dm, [key]: "" }), null);
});
test("外部サイト・認証情報・クエリ付き招待リンクを公開しない", () => {
  for (const url of ["javascript:alert(1)", "https://join.slack.com.evil.test/t/a/shared_invite/b", "https://user@join.slack.com/t/a/shared_invite/b", dm.CONTACT_SLACK_INVITE_URL+"?x=1", dm.CONTACT_SLACK_INVITE_URL+"#x", "https://join.slack.com/t/a/shared_invite/a%2fb"]) {
    assert.equal(slackDmConfig({ ...dm, CONTACT_SLACK_INVITE_URL: url }), null);
  }
});
test("DM方式の有効中は自動受付と旧受付を閉じる", () => {
  assert.equal(slackContactConfig({ ...dm, CONTACT_SLACK_ENABLED: "1" }), null);
  assert.equal(contactRuntime({ ...dm, CONTACT_LOCAL_ENABLED: "1", NODE_ENV: "development", CONTACT_LOCAL_KEY: "fake", CONTACT_CODE_SECRET: "fake" }, "local"), null);
});
test("ステージングはDM設定不足と方式の混在を拒否する", () => {
  const env = { ...dm, NEXT_PUBLIC_APP_ENV: "staging", NEXT_PUBLIC_SUPABASE_PROJECT_REF: "abcdefghijklmnopqrst", NEXT_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fake", SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_key", APP_ORIGIN: "https://example.test" };
  assert.doesNotThrow(() => checkStaging(env));
  assert.doesNotThrow(() => checkStaging({ ...env, CONTACT_SLACK_DM_NAME: "" }));
  assert.throws(() => checkStaging({ ...env, CONTACT_SLACK_DM_ENABLED: "true" }));
  for (const key of ["CONTACT_SLACK_ENABLED", "CONTACT_STAGING_ENABLED", "CONTACT_LOCAL_ENABLED", "CONTACT_SLACK_DELIVERY_ENABLED"]) assert.throws(() => checkStaging({ ...env, [key]: "1" }));
});

test("担当者名が旧設定に残っていても公開用設定へ含めない", () => {
  const config = slackDmConfig({ ...dm, CONTACT_SLACK_DM_NAME: "掲載しない担当者名" });
  assert.equal(config?.profileUrl, "https://example.slack.com/team/UEXAMPLE1");
  assert.equal(JSON.stringify(config).includes("掲載しない担当者名"), false);
  assert.equal(config && "name" in config, false);
});
