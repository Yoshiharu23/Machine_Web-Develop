import { departments, type DepartmentId } from "../departments/data.ts";

export type Book = {
  id: string;
  title: string;
  author: string;
  summary: string;
  department_id: DepartmentId | null;
  created_at: string;
  updated_at: string;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const departmentIds = new Set<string>(departments.map(({ id }) => id));

export function parseBookCreate(value: unknown): { title: string; author: string; summary: string; department_id: DepartmentId | null } | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const author = typeof input.author === "string" ? input.author.trim() : "";
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  const departmentId = input.department_id === undefined || input.department_id === "" || input.department_id === null ? null
    : typeof input.department_id === "string" && departmentIds.has(input.department_id) ? input.department_id as DepartmentId : undefined;
  if (!title || [...title].length > 200 || [...author].length > 200 || [...summary].length > 5000
    || departmentId === undefined || /[\u0000-\u001f\u007f]/.test(title + author + summary)) return null;
  return { title, author, summary, department_id: departmentId };
}

export function parseBookUpdate(value: unknown): { id: string; summary: string } | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const id = typeof input.id === "string" ? input.id : "";
  const summary = typeof input.summary === "string" ? input.summary.trim() : "";
  if (!uuidPattern.test(id) || [...summary].length > 5000 || /[\u0000-\u001f\u007f]/.test(summary)) return null;
  return { id, summary };
}
