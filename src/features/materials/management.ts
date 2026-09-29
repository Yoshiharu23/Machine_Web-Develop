import type { Database } from "../../types/database.ts";
import { validateMaterialMetadata, type MaterialMetadata } from "./validation.ts";

export type ManagedMaterial = Database["public"]["Tables"]["materials"]["Row"] & {
  department_ids: string[]; visibility: "members" | "department" | "confidential";
};
export type ManagementList = { items: ManagedMaterial[]; total: number };
export type MaterialCommand = {
  request_id: string; target_id: string; operation: "create" | "update" | "hide" | "restore";
  expected_revision: number; metadata: MaterialMetadata | null; visibility: string; reason: string;
};
export const mutationErrors: Record<string, string> = {
  forbidden: "この資料を更新する権限がありません。担当範囲と閲覧許可をご確認ください。",
  not_found: "資料が見つからないか、利用できません。",
  conflict: "他の更新があるため保存できませんでした。最新の内容を再読み込みしてご確認ください。",
  duplicate: "同じURLなど、重複する登録があります。管理一覧で既存の資料をご確認ください。",
  invalid: "入力内容を確認してください。",
};
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export function validateMaterialCommand(input: unknown): { ok: true; command: MaterialCommand } | { ok: false; errors: Record<string, string> } {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, errors: { form: mutationErrors.invalid } };
  const value = input as Record<string, unknown>;
  const keys = ["request_id", "target_id", "operation", "expected_revision", "metadata", "visibility", "reason"];
  if (Object.keys(value).some((key) => !keys.includes(key)) || !isUuid(value.request_id) || !isUuid(value.target_id)
    || !["create", "update", "hide", "restore"].includes(String(value.operation))
    || !Number.isSafeInteger(value.expected_revision) || Number(value.expected_revision) < 0 || Number(value.expected_revision) >= 2147483647
    || typeof value.reason !== "string" || !value.reason.trim() || [...value.reason.trim()].length > 500 || value.reason.includes("\0")) {
    return { ok: false, errors: { form: "操作・更新理由を確認してください。" } };
  }
  const command = { ...value, reason: value.reason.trim() } as MaterialCommand;
  if (command.operation === "create" || command.operation === "update") {
    if (!["members", "department", "confidential"].includes(String(value.visibility))) return { ok: false, errors: { visibility: "閲覧範囲を選択してください。" } };
    const parsed = validateMaterialMetadata(value.metadata);
    if (!parsed.ok) return parsed;
    command.metadata = parsed.data;
  } else {
    if (value.metadata !== null || value.visibility !== "") return { ok: false, errors: { form: mutationErrors.invalid } };
  }
  return { ok: true, command };
}
