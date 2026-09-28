import assert from "node:assert/strict";
import { test } from "node:test";
import { canReadDepartment, managedDepartments } from "../../src/features/workspace/permissions.ts";

test("複数所属・担当と閲覧許可を照合し、責任者にも所属外の暗黙閲覧を認めない", () => {
  const member = { memberships: ["finance", "ai-data"], roles: [], scopes: [] };
  assert.equal(canReadDepartment(member, "finance"), true);
  assert.equal(canReadDepartment(member, "ai-data"), true);
  assert.equal(canReadDepartment(member, "app-development"), false);
  const lead = { memberships: ["finance"], roles: ["operations_lead"], scopes: [] };
  assert.equal(canReadDepartment(lead, "ai-data"), false);
  assert.equal(managedDepartments(lead).length, 3);
  assert.equal(canReadDepartment({ ...lead, scopes: ["ai-data"] }, "ai-data"), true);
  assert.equal(canReadDepartment({ ...member, memberships: ["unknown"] }, "unknown"), false);
});

test("担当範囲だけでは昇格せず、役割回収後に運用導線・担当による閲覧が消える", () => {
  const operator = { memberships: [], roles: ["operator"], scopes: ["app-development", "unknown"] };
  assert.equal(canReadDepartment(operator, "app-development"), true);
  assert.deepEqual(managedDepartments(operator).map(({ id }) => id), ["app-development"]);
  const revoked = { ...operator, roles: [] };
  assert.equal(canReadDepartment(revoked, "app-development"), false);
  assert.deepEqual(managedDepartments(revoked), []);
  assert.deepEqual(managedDepartments({ ...operator, scopes: [] }), []);
});
