import { randomBytes } from "node:crypto";
import { localClients } from "./lib/local-supabase.ts";
import { fixtures, writeFixturePassword } from "./lib/fixtures.ts";
import { materialContentFixtures, materialFixtures } from "./lib/material-fixtures.ts";

export async function seedLocal() {
  const { admin } = localClients();
  const fixturePassword = randomBytes(24).toString("base64url");
  // Authの内部テーブルへ直接INSERTせず、公式の管理APIでログイン可能な利用者を作る。
  const users = [];
  const ids = new Map<string, string>();
  for (let page = 1; ; page++) {
    const result = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (result.error) throw new Error("テスト利用者の一覧取得に失敗しました。");
    users.push(...result.data.users);
    if (result.data.users.length < 100) break;
  }
  for (const fixture of fixtures) {
    const existing = users.find((user) => user.email === fixture.email);
    const attributes = { email: fixture.email, password: fixturePassword, email_confirm: true };
    const result = existing
      ? await admin.auth.admin.updateUserById(existing.id, attributes)
      : await admin.auth.admin.createUser(attributes);
    if (result.error || !result.data.user) throw new Error("架空のAuth利用者を作成できませんでした。");
    const id = result.data.user.id;
    ids.set(fixture.email, id);
    const member = await admin.from("members").upsert({ id, display_name: fixture.name, status: fixture.status });
    if (member.error) throw new Error("会員の初期化に失敗しました。マイグレーションを確認してください。");
    // 対象の架空ユーザーだけを同期する。再実行しても所属・役割を重複させない。
    for (const table of ["department_memberships", "member_operation_roles", "operator_department_scopes"] as const) {
      const cleared = await admin.from(table).delete().eq("member_id", id);
      if (cleared.error) throw new Error("架空ユーザーの関連データを初期化できませんでした。");
    }
    const memberships = await admin.from("department_memberships").insert(fixture.departments.map((department_id) => ({ member_id: id, department_id })));
    if (memberships.error) throw new Error("所属の初期化に失敗しました。");
    if (fixture.roles.length) {
      const roles = await admin.from("member_operation_roles").insert(fixture.roles.map((role) => ({ member_id: id, role })));
      if (roles.error) throw new Error("運用役割の初期化に失敗しました。");
    }
    if (fixture.scopes.length) {
      const scopes = await admin.from("operator_department_scopes").insert(fixture.scopes.map((department_id) => ({ member_id: id, department_id })));
      if (scopes.error) throw new Error("担当範囲の初期化に失敗しました。");
    }
  }
  const author = ids.get("lead@example.test")!;
  for (const fixture of materialFixtures) {
    const acl = await admin.from("access_resources").upsert({ id: fixture.id, visibility: fixture.visibility, department_id: fixture.accessDepartment });
    if (acl.error) throw new Error("架空資料のACL初期化に失敗しました。");
    const material = await admin.from("materials").upsert({ id: fixture.id, title: fixture.title, description: "B06の検証専用。実在する資料ではありません。", file_url: fixture.url, file_type: fixture.type, academic_year: fixture.year, category_id: fixture.category, tags: [...fixture.tags], managed_department_id: fixture.managedDepartment, created_by: author, updated_by: author, deleted_at: null, deleted_by: null, source_status: "verified", revision: 1 });
    if (material.error) throw new Error("架空資料の初期化に失敗しました。");
    const cleared = await admin.from("material_departments").delete().eq("material_id", fixture.id);
    const grants = await admin.from("resource_grants").delete().eq("resource_id", fixture.id);
    if (cleared.error || grants.error) throw new Error("架空資料の関連データ初期化に失敗しました。");
    if (fixture.departments.length) {
      const links = await admin.from("material_departments").insert(fixture.departments.map((department_id) => ({ material_id: fixture.id, department_id })));
      if (links.error) throw new Error("架空資料の部門分類を作成できませんでした。");
    }
    if (fixture.visibility === "confidential") {
      const granted = await admin.from("resource_grants").insert({ resource_id: fixture.id, member_id: ids.get("member@example.test")! });
      if (granted.error) throw new Error("架空資料の個別許可を作成できませんでした。");
    }
  }
  for (const fixture of materialContentFixtures) {
    const content = await admin.from("material_contents").upsert({
      material_id: fixture.material_id, drive_file_id: `fixture-${fixture.material_id}`,
      drive_revision: "fixture-1", content_hash: `fixture-${fixture.material_id}-content`,
      status: "ready", mime_type: "application/pdf", extracted_at: new Date().toISOString(), error_code: null,
    });
    if (content.error) throw new Error("検索本文の初期化に失敗しました。");
    const cleared = await admin.from("material_chunks").delete().eq("material_id", fixture.material_id);
    if (cleared.error) throw new Error("検索チャンクの初期化に失敗しました。");
    const chunk = await admin.from("material_chunks").insert({
      material_id: fixture.material_id, chunk_index: 0, content: fixture.content,
      page_number: fixture.page_number, section_title: fixture.section_title,
      content_hash: `fixture-${fixture.material_id}-chunk-0`,
    });
    if (chunk.error) throw new Error("検索チャンクの投入に失敗しました。");
  }
  writeFixturePassword(fixturePassword);
  console.log(`Local fixtures ready: ${fixtures.length} synthetic accounts. Credentials kept in ignored local state.`);
}
