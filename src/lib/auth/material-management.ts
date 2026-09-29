import "server-only";
import { currentMember } from "./member";
import type { ManagementList } from "@/features/materials/management";

export async function managedMaterials(page = 0, id?: string) {
  const member = await currentMember();
  if (!member.ok) return { ok: false as const, status: member.status };
  const result = await member.client.rpc("list_managed_materials", { page_number: page, ...(id ? { target_id: id } : {}) }).abortSignal(AbortSignal.timeout(10_000));
  if (result.error) return { ok: false as const, status: result.error.code === "42501" ? 403 : 503 };
  return { ok: true as const, data: result.data as ManagementList };
}
