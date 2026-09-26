import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// ローカル専用の架空アカウント。パスワードはseed時に生成しGit管理対象外へ保存。
export function readFixturePassword() {
  return readFileSync("supabase/.temp/test-password", "utf8").trim();
}

export function writeFixturePassword(password: string) {
  mkdirSync("supabase/.temp", { recursive: true });
  writeFileSync("supabase/.temp/test-password", password, { mode: 0o600 });
}

export const fixtures = [
  { email: "member@example.test", name: "テスト一般会員", status: "active", departments: ["finance"], roles: [], scopes: [] },
  { email: "multi@example.test", name: "テスト複数部門会員", status: "active", departments: ["finance", "ai-data"], roles: [], scopes: [] },
  { email: "operator@example.test", name: "テスト運用担当", status: "active", departments: ["app-development"], roles: ["operator"], scopes: ["app-development"] },
  { email: "lead@example.test", name: "テスト運用責任者", status: "active", departments: ["finance"], roles: ["operations_lead"], scopes: [] },
  { email: "suspended@example.test", name: "テスト停止済み会員", status: "suspended", departments: ["ai-data"], roles: [], scopes: [] },
] as const;
