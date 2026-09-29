import { departments } from "../departments/data.ts";
import { materialCategories, type MaterialType } from "./validation.ts";
import type { Database } from "../../types/database.ts";

export const categoryLabels = { study: "勉強会", planning: "企画", minutes: "議事録", reference: "参考資料", other: "その他" };
export const typeLabels = { pdf: "PDF", colab: "Colab", youtube: "YouTube", other: "その他" };
export type LibraryFilters = { q: string; department: string; year: string; category: string; tag: string; sort: "newest" | "oldest"; page: number };
export type LibraryItem = Pick<Database["public"]["Tables"]["materials"]["Row"], "id" | "title" | "description" | "file_type" | "academic_year" | "category_id" | "tags" | "created_at"> & { department_ids: string[] };
export type LibraryResults = { items: LibraryItem[]; total: number };
export function parseLibraryFilters(query: Record<string, string | string[] | undefined>): { ok: true; filters: LibraryFilters } | { ok: false } {
  if (Object.values(query).some((value) => Array.isArray(value))) return { ok: false };
  const value = (key: string) => (query[key] as string | undefined ?? "").trim();
  const filters = { q: value("q"), department: value("department"), year: value("year") === "なし" ? "none" : value("year"), category: value("category"), tag: value("tag"), sort: value("sort") || "newest", page: value("page") ? Number(value("page")) : 1 };
  if ([...filters.q].length > 100 || [...filters.tag].length > 40 || /[\u0000-\u001f\u007f]/.test(filters.q + filters.tag)
    || !["", "common", ...departments.map(({ id }) => id)].includes(filters.department)
    || !["", ...materialCategories].includes(filters.category)
    || !["", "none"].includes(filters.year) && !/^(19\d{2}|[2-9]\d{3})$/.test(filters.year)
    || !["newest", "oldest"].includes(filters.sort) || !Number.isSafeInteger(filters.page) || filters.page < 1 || filters.page > 10000) return { ok: false };
  return { ok: true, filters: filters as LibraryFilters };
}
export function libraryUrl(filters: LibraryFilters, page = filters.page) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) if (value !== "") params.set(key, String(value));
  return `/app/materials?${params}`;
}
// 埋め込みはDrive PDFの固定パスのみ。任意のURL・HTMLは埋め込まない。
export function pdfPreviewUrl(type: MaterialType, raw: string): string | null {
  try {
    const url = new URL(raw);
    if (type !== "pdf" || url.origin !== "https://drive.google.com" || url.username || url.password) return null;
    const match = /^\/file\/d\/([A-Za-z0-9_-]{10,})\/(?:view|preview)$/.exec(url.pathname);
    if (!match) return null;
    const preview = new URL(`https://drive.google.com/file/d/${match[1]}/preview`);
    const key = url.searchParams.get("resourcekey");
    if (key && /^[A-Za-z0-9_-]{1,200}$/.test(key)) preview.searchParams.set("resourcekey", key);
    return preview.href;
  } catch { return null; }
}
