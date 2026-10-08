import "server-only";
import { currentMember } from "./member";
import type { MaterialSearchResults } from "@/features/materials/search";
export async function searchMaterialContent(keyword: string, page = 1) {
  const member = await currentMember();
  if (!member.ok) return member;
  const { data, error } = await member.client.rpc("search_material_content", {
    keyword, page_number: page,
  }).abortSignal(AbortSignal.timeout(10_000));
  if (error || !data || typeof data !== "object") return { ok: false as const, status: 503 };
  return { ok: true as const, client: member.client, data: data as MaterialSearchResults };
}
