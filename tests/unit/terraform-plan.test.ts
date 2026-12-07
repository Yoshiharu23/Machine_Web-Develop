import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPlan } from "../../scripts/check-terraform-plan.ts";

function plan(environment: "staging" | "production" = "production") {
  const ids = environment === "production"
    ? ["srv-dc7ap0mtlv9c73dtcilg", "glvbcpbwtzwbbahjshwo"]
    : ["srv-dav60uvlk1mc73f0r290", "afyqdlzryonojsrsriek"];
  return {
    format_version: "1.2", complete: true,
    resource_changes: [
      { mode: "managed", address: "module.environment.render_web_service.app",
        change: { actions: ["no-op"], before: { id: ids[0] }, after: { id: ids[0] }, importing: { id: ids[0] } } },
      { mode: "managed", address: "module.environment.supabase_settings.auth",
        change: { actions: ["update"], before: { id: ids[1] }, after: { id: ids[1], project_ref: ids[1] }, importing: { id: ids[1] } } },
    ],
  };
}

test("Terraformの既存IDのimport・更新を許可し、出力には設定値を含めない", () => {
  for (const environment of ["staging", "production"] as const) {
    const data = plan(environment);
    Object.assign(data.resource_changes[0].change.after, { env_vars: { SECRET: "not-for-output" } });
    assert.equal(checkPlan(data, environment).length, 2);
    assert.equal(JSON.stringify(checkPlan(data, environment)).includes("not-for-output"), false);
  }
});

test("Terraformの新規作成・削除・置換・別環境・対象変更を拒否する", () => {
  for (const actions of [["create"], ["delete"], ["delete", "create"], ["read"], []]) {
    const data = plan();
    data.resource_changes[0].change.actions = actions;
    assert.throws(() => checkPlan(data, "production"));
  }
  assert.throws(() => checkPlan(plan(), "staging"));
  assert.throws(() => checkPlan(plan(), "preview"));
  for (const patch of [
    { address: "render_web_service.other" },
    { change: { actions: ["update"], after: { id: "wrong" } } },
    { change: { actions: ["update"], after: {} } },
  ]) {
    const data = plan();
    Object.assign(data.resource_changes[0], patch);
    assert.throws(() => checkPlan(data, "production"));
  }
  const duplicate = plan();
  duplicate.resource_changes[1] = duplicate.resource_changes[0];
  assert.throws(() => checkPlan(duplicate, "production"));
});

test("Terraformの不完全plan・未知形式・IDすり替えを拒否する", () => {
  for (const patch of [{ complete: false }, { errored: true }, { format_version: "2.0" }, { resource_changes: [] }]) {
    assert.throws(() => checkPlan({ ...plan(), ...patch }, "production"));
  }
  const data = plan();
  data.resource_changes[0].change.importing.id = "srv-other";
  assert.throws(() => checkPlan(data, "production"));
  const project = plan();
  project.resource_changes[1].change.after.project_ref = "afyqdlzryonojsrsriek";
  assert.throws(() => checkPlan(project, "production"));
});
