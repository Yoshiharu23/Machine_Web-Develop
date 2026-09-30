import "server-only";
import { currentMember } from "./member";
import { isUuid } from "@/features/materials/management";
import type { LibraryFilters, LibraryResults } from "@/features/materials/library";

export async function searchLibrary(filters: LibraryFilters) {
  const member = await currentMember();
  if (!member.ok) return member;
  const { data, error } = await member.client.rpc("search_materials", {
    keyword: filters.q, department_filter: filters.department, year_filter: filters.year,
    category_filter: filters.category, tag_filter: filters.tag, sort_order: filters.sort, page_number: filters.page,
  }).abortSignal(AbortSignal.timeout(10_000));
  if (error || !data) return { ok: false as const, status: 503 };
  return { ok: true as const, data: data as LibraryResults };
}
export async function readLibraryMaterial(id: string) {
  const member = await currentMember();
  if (!member.ok) return member;
  if (!isUuid(id)) return { ok: false as const, status: 404 };
  const result = await member.client.from("materials").select("id,title,description,file_url,file_type,academic_year,category_id,tags,created_at,updated_at").eq("id", id).abortSignal(AbortSignal.timeout(10_000)).maybeSingle();
  if (result.error) return { ok: false as const, status: 503 };
  if (!result.data) return { ok: false as const, status: 404 };
  return { ok: true as const, material: result.data };
}
