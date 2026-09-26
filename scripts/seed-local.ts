import { randomBytes } from "node:crypto";
import { localClients } from "./lib/local-supabase.ts";
import { fixtures, writeFixturePassword } from "./lib/fixtures.ts";

export async function seedLocal() {
  const { admin } = localClients();
  const fixturePassword = randomBytes(24).toString("base64url");
  // Authの内部テーブルへ直接INSERTせず、公式の管理APIでログイン可能な利用者を作る。
  const users = [];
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
  writeFixturePassword(fixturePassword);
  console.log(`Local fixtures ready: ${fixtures.length} synthetic accounts. Credentials kept in ignored local state.`);
}
