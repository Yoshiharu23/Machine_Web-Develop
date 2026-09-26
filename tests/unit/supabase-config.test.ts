import assert from "node:assert/strict";
import { test } from "node:test";
import { readSupabasePublicConfig } from "../../src/lib/supabase/config.ts";

const key = "sb_publishable_local_test_value";
test("ローカル公開キーを受け付ける", () => {
  assert.equal(readSupabasePublicConfig({ url: "http://127.0.0.1:54321", publishableKey: key }).url, "http://127.0.0.1:54321");
});
test("CLIのlegacy anon JWTを受け付ける", () => {
  const jwt = `e30.${Buffer.from(JSON.stringify({ role: "anon" })).toString("base64url")}.signature`;
  assert.equal(readSupabasePublicConfig({ url: "http://localhost:54321", publishableKey: jwt }).publishableKey, jwt);
});
test("設定不足と管理用キーを拒否し、エラーにキーを含めない", () => {
  for (const publishableKey of [undefined, "", "sb_secret_do_not_expose", `e30.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.signature`, "invalid-value"]) {
    assert.throws(() => readSupabasePublicConfig({ url: "http://localhost:54321", publishableKey }), (error: Error) => {
      if (publishableKey) assert.equal(error.message.includes(publishableKey), false);
      return true;
    });
  }
  assert.throws(() => readSupabasePublicConfig({ url: undefined, publishableKey: key }));
});
test("本番・別ホスト・紛らわしいローカルURLを拒否する", () => {
  for (const url of ["https://project.supabase.co", "http://localhost.evil.test:54321", "http://localhost:54322", "http://user:password@localhost:54321", "http://localhost:54321/rest/v1", "http://localhost:54321/?redirect=remote", "not-a-url"]) {
    assert.throws(() => readSupabasePublicConfig({ url, publishableKey: key }));
  }
});
