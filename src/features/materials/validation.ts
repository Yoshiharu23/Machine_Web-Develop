import { departments } from "../departments/data.ts";

export const materialTypes = ["pdf", "colab", "youtube", "other"] as const;
export const materialCategories = ["study", "planning", "minutes", "reference", "other"] as const;
export type MaterialType = typeof materialTypes[number];
export type MaterialCategory = typeof materialCategories[number];
export type MaterialMetadata = {
  title: string; description: string; file_url: string; file_type: MaterialType;
  academic_year: number | null; category_id: MaterialCategory; tags: string[];
  department_ids: string[]; managed_department_id: string | null;
};

// 入力境界用。ID・ACL・更新者・時刻・削除状態は別の認可済みサーバー処理で設定する。
export function validateMaterialMetadata(input: unknown):
  { ok: true; data: MaterialMetadata } | { ok: false; errors: Record<string, string> } {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, errors: { form: "資料情報を確認してください。" } };
  const value = input as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const length = (text: string) => [...text].length; // PostgreSQLのchar_lengthと揃える。
  function text(key: string, max: number, required: boolean) {
    const raw = value[key];
    if (typeof raw !== "string") { errors[key] = "文字列で入力してください。"; return ""; }
    const result = raw.trim();
    if ((required && !result) || length(result) > max || result.includes("\0")) errors[key] = `文字数を確認してください（${required ? 1 : 0}〜${max}文字）。`;
    return result;
  }
  const title = text("title", 200, true);
  if (/[\u0000-\u001f\u007f]/.test(title)) errors.title = "タイトルに改行・制御文字は使えません。";
  const description = text("description", 5000, false);
  let file_url = text("file_url", 2048, true);
  try {
    if (/[\s\\\u0000-\u001f\u007f]/.test(file_url)) throw new Error();
    const url = new URL(file_url);
    if (url.protocol !== "https:" || url.username || url.password || url.port) throw new Error();
    file_url = url.href;
    if (length(file_url) > 2048 || !/^https:\/\/([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]([a-z0-9-]*[a-z0-9])?(\/[^\s\\]*)?$/.test(file_url)) throw new Error();
  } catch { errors.file_url = "認証情報やポート番号を含まないHTTPSのURLを入力してください。"; }
  const file_type = value.file_type as MaterialType;
  if (!materialTypes.includes(file_type)) errors.file_type = "資料の種類を選択してください。";
  if (file_type === "colab" && !file_url.startsWith("https://colab.research.google.com/")) errors.file_url = "ColabのURLを入力してください。";
  if (file_type === "youtube" && !/^https:\/\/(?:(?:www\.|m\.)?youtube\.com|youtu\.be)\//.test(file_url)) errors.file_url = "YouTubeのURLを入力してください。";
  const academic_year = value.academic_year;
  if (academic_year !== null && (!Number.isInteger(academic_year) || Number(academic_year) < 1900 || Number(academic_year) > 9999)) errors.academic_year = "年度なし、または1900〜9999の整数を指定してください。";
  const category_id = value.category_id as MaterialCategory;
  if (!materialCategories.includes(category_id)) errors.category_id = "カテゴリを選択してください。";
  const tags = value.tags;
  if (!Array.isArray(tags) || tags.length > 20 || tags.some((tag) => typeof tag !== "string" || !tag || length(tag) > 40 || tag !== tag.trim() || /[\u0000-\u001f\u007f]/.test(tag)) || new Set(tags).size !== tags.length) errors.tags = "タグは重複・空白を除き、各40文字以内、20個まで指定してください。";
  const known = (id: unknown) => typeof id === "string" && departments.some((department) => department.id === id);
  const department_ids = value.department_ids;
  if (!Array.isArray(department_ids) || department_ids.some((id) => !known(id)) || new Set(department_ids).size !== department_ids.length) errors.department_ids = "部門は重複なく指定してください。全部門共通は空配列です。";
  const managed_department_id = value.managed_department_id;
  if (managed_department_id !== null && !known(managed_department_id)) errors.managed_department_id = "更新を担当する部門、または全部門共通を指定してください。";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { title, description, file_url, file_type, academic_year: academic_year as number | null, category_id, tags: tags as string[], department_ids: department_ids as string[], managed_department_id: managed_department_id as string | null } };
}
