import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import type { MaterialCommand, ManagementList } from "../../src/features/materials/management.ts";

const { admin, publicClient } = localClients();
async function login(email: string) {
  const client = publicClient();
  const signed = await client.auth.signInWithPassword({ email, password: readFixturePassword() });
  assert.equal(signed.error, null); return { client, id: signed.data.user!.id };
}
function createCommand(department: string | null = "app-development"): MaterialCommand {
  const id = randomUUID();
  return { request_id: randomUUID(), target_id: id, operation: "create", expected_revision: 0, visibility: "members", reason: "B07検証",
    metadata: { title: "資料管理テスト", description: "架空資料", file_url: `https://example.test/${id}.pdf`, file_type: "pdf", academic_year: null, category_id: "other", tags: [], department_ids: ["finance", "app-development"], managed_department_id: department } };
}
async function mutate(client: ReturnType<typeof publicClient>, command: MaterialCommand) {
  const result = await client.rpc("mutate_material", command);
  assert.equal(result.error, null);
  return result.data as { ok: boolean; code?: string; id?: string; revision?: number };
}
async function clean(id: string) {
  await admin.from("materials").delete().eq("id", id); await admin.from("access_resources").delete().eq("id", id);
}

test("登録・更新・非表示・復元を原子的に記録し、確認待ち資料は会員へ返さない", async () => {
  const operator = await login("operator@example.test");
  const member = await login("member@example.test");
  const command = createCommand();
  try {
    assert.deepEqual(await mutate(operator.client, command), { ok: true, id: command.target_id, revision: 1 });
    const stored = (await admin.from("materials").select("*").eq("id", command.target_id).single()).data!;
    assert.equal(stored.created_by, operator.id); assert.equal(stored.updated_by, operator.id); assert.equal(stored.source_status, "pending");
    assert.deepEqual((await member.client.from("materials").select("*").eq("id", command.target_id)).data, []);
    const managed = await operator.client.rpc("list_managed_materials", { target_id: command.target_id });
    assert.equal((managed.data as ManagementList).items[0].title, "資料管理テスト");
    const edit = { ...command, request_id: randomUUID(), operation: "update" as const, expected_revision: 1, metadata: { ...command.metadata!, title: "変更後" } };
    assert.equal((await mutate(operator.client, edit)).revision, 2);
    for (const [operation, revision] of [["hide", 2], ["restore", 3]] as const) {
      assert.equal((await mutate(operator.client, { ...edit, request_id: randomUUID(), operation, expected_revision: revision, metadata: null, visibility: "" })).revision, revision + 1);
    }
    const audit = await admin.from("material_audit").select("*").eq("material_id", command.target_id).eq("outcome", "success");
    assert.equal(audit.data?.length, 4); assert.ok(audit.data!.every((event) => event.actor_id === operator.id));
    assert.ok(audit.data!.every((event) => !("file_url" in event) && !("description" in event)));
    assert.equal((await operator.client.from("material_audit").select("*")).error?.code, "42501");
    assert.equal((await operator.client.from("material_requests").select("*")).error?.code, "42501");
    assert.equal((await admin.from("material_audit").delete().eq("material_id", command.target_id)).error?.code, "42501");
    assert.equal((await operator.client.from("materials").update({ source_status: "verified" }).eq("id", command.target_id)).error?.code, "42501");
  } finally { await clean(command.target_id); }
});

test("一般会員・停止・担当外・機密未許可を拒否し、分類で権限を増やさない", async () => {
  const operator = await login("operator@example.test"); const member = await login("member@example.test");
  const lead = await login("lead@example.test"); const suspended = await login("suspended@example.test");
  const command = createCommand(); command.visibility = "confidential";
  try {
    assert.equal((await mutate(member.client, command)).code, "forbidden");
    assert.equal((await mutate(suspended.client, command)).code, "forbidden");
    assert.equal((await mutate(operator.client, createCommand("finance"))).code, "forbidden");
    assert.equal((await mutate(operator.client, createCommand(null))).code, "forbidden");
    assert.equal((await mutate(operator.client, command)).ok, true);
    const edit = { ...command, request_id: randomUUID(), operation: "update" as const, expected_revision: 1 };
    assert.equal((await mutate(lead.client, edit)).code, "forbidden");
    assert.deepEqual((await lead.client.rpc("list_managed_materials", { target_id: command.target_id })).data, { items: [], total: 0 });
    assert.equal((await mutate(operator.client, { ...edit, metadata: { ...edit.metadata!, managed_department_id: "finance" } })).code, "forbidden");
    assert.equal((await mutate(operator.client, { ...edit, visibility: "members" })).code, "forbidden");
    await admin.from("member_operation_roles").delete().eq("member_id", operator.id);
    assert.equal((await mutate(operator.client, command)).code, "forbidden"); // 成功した要求の再送でも回収を反映。
    assert.equal((await operator.client.rpc("list_managed_materials", {})).error?.code, "42501");
  } finally {
    await admin.from("member_operation_roles").upsert({ member_id: operator.id, role: "operator" }); await clean(command.target_id);
  }
});

test("同じ送信IDの連打・応答不明後の再送は一回だけ保存し、同時編集は一方を拒否", async () => {
  const { client } = await login("operator@example.test"); const command = createCommand();
  try {
    const repeated = await Promise.all([mutate(client, command), mutate(client, command)]);
    assert.deepEqual(repeated[0], repeated[1]); assert.equal(repeated[0].revision, 1);
    assert.equal((await admin.from("material_audit").select("id").eq("request_id", command.request_id).eq("outcome", "success")).data?.length, 1);
    assert.equal((await mutate(client, { ...command, metadata: { ...command.metadata!, title: "異なる入力" } })).code, "conflict");
    const edits = await Promise.all(["編集A", "編集B"].map((title) => mutate(client, { ...command, request_id: randomUUID(), operation: "update", expected_revision: 1, metadata: { ...command.metadata!, title } })));
    assert.equal(edits.filter((result) => result.ok).length, 1); assert.equal(edits.filter((result) => result.code === "conflict").length, 1);
    const row = (await admin.from("materials").select("revision").eq("id", command.target_id).single()).data!;
    assert.equal(row.revision, 2);
  } finally { await clean(command.target_id); }
});

test("重複URL・不正分類はACLも含めて取り消し、失敗を監査に記録する", async () => {
  const { client } = await login("operator@example.test"); const command = createCommand(); const duplicate = createCommand(); const invalid = createCommand();
  try {
    assert.equal((await mutate(client, command)).ok, true);
    duplicate.metadata!.file_url = command.metadata!.file_url;
    assert.equal((await mutate(client, duplicate)).code, "duplicate");
    invalid.metadata!.department_ids = ["unknown"];
    assert.equal((await mutate(client, invalid)).code, "invalid");
    assert.deepEqual((await admin.from("access_resources").select("*").in("id", [duplicate.target_id, invalid.target_id])).data, []);
    const audit = await admin.from("material_audit").select("*").in("material_id", [duplicate.target_id, invalid.target_id]);
    assert.equal(audit.data?.length, 2); assert.ok(audit.data!.every((row) => row.outcome === "rejected"));
    const forged = { ...createCommand(), metadata: { ...command.metadata!, updated_by: randomUUID(), source_status: "verified" } };
    assert.equal((await mutate(client, forged)).code, "invalid");
  } finally { await clean(command.target_id); await clean(duplicate.target_id); await clean(invalid.target_id); }
});

test("URL変更は確認済み状態を失効させ、メタデータ変更や復元で勝手に再公開しない", async () => {
  const { client } = await login("operator@example.test"); const command = createCommand();
  try {
    assert.equal((await mutate(client, command)).ok, true);
    await admin.from("materials").update({ source_status: "verified" }).eq("id", command.target_id);
    assert.equal((await client.from("materials").select("id").eq("id", command.target_id)).data?.length, 1);
    const edit = { ...command, request_id: randomUUID(), operation: "update" as const, expected_revision: 1, metadata: { ...command.metadata!, file_url: `https://example.test/${randomUUID()}.pdf` } };
    assert.equal((await mutate(client, edit)).ok, true);
    assert.deepEqual((await client.from("materials").select("id").eq("id", command.target_id)).data, []);
    assert.equal((await admin.from("materials").select("source_status").eq("id", command.target_id).single()).data?.source_status, "pending");
    assert.equal((await mutate(client, { ...edit, request_id: randomUUID(), expected_revision: 2, metadata: { ...edit.metadata!, title: "説明情報だけ変更" } })).revision, 3);
    for (const [operation, revision] of [["hide", 3], ["restore", 4]] as const) {
      assert.equal((await mutate(client, { ...edit, request_id: randomUUID(), operation, expected_revision: revision, metadata: null, visibility: "" })).revision, revision + 1);
    }
    assert.deepEqual((await client.from("materials").select("id").eq("id", command.target_id)).data, []);
    assert.equal((await admin.from("materials").select("source_status").eq("id", command.target_id).single()).data?.source_status, "pending");
  } finally { await clean(command.target_id); }
});
