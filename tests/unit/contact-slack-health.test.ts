import assert from "node:assert/strict";
import { test } from "node:test";
import { verifySlackContact } from "../../scripts/lib/slack-contact-health.ts";
import type { SlackContactConfig } from "../../src/features/contact-slack/config.ts";
const config = { team: "TTEST00001", botToken: "xoxb-fake", staff: ["USTAFF001"] } as SlackContactConfig;
function mock(mode = "valid") {
  const calls: string[] = [];
  const request: typeof fetch = async url => {
    const method = String(url).split("/").at(-1)!; calls.push(method);
    assert.ok(["auth.test", "users.info"].includes(method));
    return Response.json(method === "auth.test" ? { ok: true, team_id: mode === "wrong-team" ? "TOTHER001" : config.team, user_id: "UBOT00001" } : { ok: true, user: { id: "USTAFF001", team_id: config.team, deleted: mode === "deleted" } }, { headers: { "x-oauth-scopes": mode === "missing-scope" ? "commands" : "commands,groups:write,groups:read,chat:write,users:read" } });
  };
  return { request, calls };
}
test("接続診断は読み取りだけで権限と担当者を確認", async () => {
  const f = mock(); assert.deepEqual(await verifySlackContact(config, f.request), { workspaceVerified: true, scopesVerified: true, staffVerified: 1 });
  assert.deepEqual(f.calls, ["auth.test", "users.info"]);
});
test("違う組織・権限不足・停止担当者を正常と扱わない", async () => {
  for (const mode of ["wrong-team", "missing-scope", "deleted"]) await assert.rejects(verifySlackContact(config, mock(mode).request));
});
