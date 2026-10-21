import { currentMember } from "@/lib/auth/member";
import { callbackOrigin } from "@/lib/auth/validation";
import { parseBookCreate, parseBookUpdate } from "@/features/books/validation";

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

function sameOrigin(request: Request) {
  try {
    const origin = callbackOrigin(request.headers.get("origin"));
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "不正なリクエストです。" }, 403);
  const auth = await currentMember();
  if (!auth.ok) return reply({ error: "アクセスできません。" }, auth.status);
  let value: unknown;
  try { value = await request.json(); } catch { return reply({ error: "入力が不正です。" }, 400); }
  const book = parseBookCreate(value);
  if (!book) return reply({ error: "書名は必須です。書名・著者名は200文字以内、概要は5000文字以内で入力してください。" }, 400);
  try {
    const { data, error } = await auth.client.from("books").insert({
      ...book,
      created_by: auth.member.id,
      updated_by: auth.member.id,
    }).select("id,title,author,summary,department_id,created_at,updated_at").single();
    if (error || !data) return reply({ error: "書籍を追加できませんでした。" }, error?.code === "42501" ? 403 : 503);
    return reply(data, 201);
  } catch { return reply({ error: "書籍を追加できませんでした。" }, 503); }
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "不正なリクエストです。" }, 403);
  const auth = await currentMember();
  if (!auth.ok) return reply({ error: "アクセスできません。" }, auth.status);
  let value: unknown;
  try { value = await request.json(); } catch { return reply({ error: "入力が不正です。" }, 400); }
  const book = parseBookUpdate(value);
  if (!book) return reply({ error: "概要は5000文字以内で入力してください。" }, 400);
  try {
    const { data, error } = await auth.client.from("books")
      .update({ summary: book.summary, updated_by: auth.member.id })
      .eq("id", book.id)
      .select("id,title,author,summary,department_id,created_at,updated_at")
      .maybeSingle();
    if (error) return reply({ error: "概要を保存できませんでした。" }, error.code === "42501" ? 403 : 503);
    if (!data) return reply({ error: "書籍が見つかりません。" }, 404);
    return reply(data);
  } catch { return reply({ error: "概要を保存できませんでした。" }, 503); }
}
