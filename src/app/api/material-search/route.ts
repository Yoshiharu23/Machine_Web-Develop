import { searchAndSummarizeMaterialContent } from "@/lib/auth/material-search";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const keyword = params.get("q")?.trim() ?? "";
  if (!keyword || [...keyword].length > 200) {
    return Response.json({ error: "検索語を1〜200文字で入力してください。" }, { status: 400 });
  }
  const pageValue = params.get("page") ?? "1";
  const page = Number(pageValue);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000) {
    return Response.json({ error: "ページ番号が不正です。" }, { status: 400 });
  }
  const result = await searchAndSummarizeMaterialContent(keyword, page);
  if (!result.ok) return Response.json({ error: "検索を利用できません。" }, { status: result.status });
  return Response.json({ ...result.data, mode: result.mode }, {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
