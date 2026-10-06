import "server-only";
import type { DatabricksSearchResponse } from "@/lib/databricks/merge-material-search";

function endpointConfig() {
  const endpoint = process.env.DATABRICKS_SEARCH_ENDPOINT?.trim();
  const token = process.env.DATABRICKS_TOKEN?.trim();
  if (!endpoint || !token) throw new Error("Databricks search connection is not configured.");
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error("Databricks search endpoint is invalid.");
  }
  if (url.protocol !== "https:") {
    throw new Error("Databricks search endpoint must use HTTPS.");
  }
  return { endpoint: url.href, token };
}

function isResponse(value: unknown): value is DatabricksSearchResponse {
  return !!value && typeof value === "object" && Array.isArray((value as DatabricksSearchResponse).items);
}

export async function searchDatabricksMaterialContent(
  keyword: string,
  materialIds: string[],
  page: number,
) {
  const { endpoint, token } = endpointConfig();
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: keyword, material_ids: materialIds, page }),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Databricks search failed (${response.status}).`);
  const value: unknown = await response.json();
  if (!isResponse(value)) throw new Error("Databricks search response is invalid.");
  return value;
}
