import type { MaterialSearchResults } from "@/features/materials/search";

export type DatabricksSearchResponse = {
  items?: Array<{
    material_id?: unknown;
    score?: unknown;
    summary?: unknown;
    matches?: unknown;
  }>;
};

export function mergeDatabricksResults(
  response: DatabricksSearchResponse,
  allowedIds: Set<string>,
  local: MaterialSearchResults,
): MaterialSearchResults {
  const localById = new Map(local.items.map((item) => [item.id, item]));
  const items = response.items?.flatMap((item) => {
    if (typeof item.material_id !== "string" || !allowedIds.has(item.material_id)) return [];
    const base = localById.get(item.material_id);
    if (!base) return [];
    return [{
      ...base,
      score: typeof item.score === "number" ? item.score : base.score,
      summary: typeof item.summary === "string" ? item.summary : base.summary,
      matches: base.matches,
    }];
  }) ?? [];
  return { total: items.length, items };
}
