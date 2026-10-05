export type BasicProfile = { university: string | null; faculty: string | null; academic_department: string | null; study_year: string | null };
export const emptyProfile: BasicProfile = { university: null, faculty: null, academic_department: null, study_year: null };
export const studyYears = [
  ["b1", "学部1年"], ["b2", "学部2年"], ["b3", "学部3年"], ["b4", "学部4年"], ["b5", "学部5年"], ["b6", "学部6年"],
  ["m1", "修士1年"], ["m2", "修士2年"], ["d1", "博士1年"], ["d2", "博士2年"], ["d3", "博士3年"], ["other", "その他"],
] as const;
export const profileFields = "university,faculty,academic_department,study_year" as const;
export function parseProfile(value: unknown): BasicProfile | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  const keys = Object.keys(emptyProfile);
  if (Object.keys(body).length !== keys.length || !keys.every((key) => Object.hasOwn(body, key))) return null;
  const result = { ...emptyProfile };
  for (const key of keys as (keyof BasicProfile)[]) {
    const input = body[key];
    if (input !== null && typeof input !== "string") return null;
    const text = typeof input === "string" ? input.trim() : "";
    if (key === "study_year" ? text && !studyYears.some(([id]) => id === text) : text.length > 100) return null;
    result[key] = text || null;
  }
  return result;
}
