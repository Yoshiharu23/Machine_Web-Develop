import "server-only";
import { currentMember } from "./member";
import type { MaterialSearchResults } from "@/features/materials/search";
import type { MaterialSearchProvider } from "@/features/materials/search";
import { searchDatabricksMaterialContent } from "@/lib/databricks/material-search";
import { mergeDatabricksResults } from "@/lib/databricks/merge-material-search";

function summarizeMatches(matches: MaterialSearchResults["items"][number]["matches"]): string {
  const source = matches.map((match) => match.content).join(" ");
  const normalized = source.replace(/\s+/gu, " ").trim();
  return normalized.length > 240 ? `${normalized.slice(0, 240).trimEnd()}…` : normalized;
}

export async function searchMaterialContent(keyword: string, page = 1) {
  const member = await currentMember();
  if (!member.ok) return member;
  const { data, error } = await member.client.rpc("search_material_content", {
    keyword, page_number: page,
  }).abortSignal(AbortSignal.timeout(10_000));
  if (error || !data || typeof data !== "object") return { ok: false as const, status: 503 };
  return { ok: true as const, client: member.client, data: data as MaterialSearchResults };
}

export async function searchAndSummarizeMaterialContent(keyword: string, page = 1) {
  const result = await searchMaterialContent(keyword, page);
  if (!result.ok) return result;
  const provider = (process.env.MATERIAL_SEARCH_PROVIDER ?? "fake") as MaterialSearchProvider;
  if (provider === "databricks") {
    const catalog = await result.client.rpc("list_searchable_materials");
    if (catalog.error || !Array.isArray(catalog.data)) return { ok: false as const, status: 503 };
    const searchable = catalog.data as MaterialSearchResults["items"];
    const ids = searchable.map((item) => item.id);
    try {
      const response = await searchDatabricksMaterialContent(keyword, ids, page);
      const merged = mergeDatabricksResults(response, new Set(ids), { total: searchable.length, items: searchable });
      return { ok: true as const, data: merged, mode: "databricks" as const };
    } catch (error) {
      console.error("Databricks material search failed", error);
      return { ok: false as const, status: 503 };
    }
  }
  if (provider !== "fake") return { ok: false as const, status: 503 };
  return {
    ok: true as const,
    data: {
      ...result.data,
      items: result.data.items.map((item) => ({ ...item, summary: summarizeMatches(item.matches) })),
    },
    mode: "fake" as const,
  };
}
