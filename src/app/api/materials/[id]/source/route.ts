import { readLibraryMaterial } from "@/lib/auth/material-library";
import { pdfPreviewUrl } from "@/features/materials/library";
import { validateMaterialMetadata } from "@/features/materials/validation";
const headers = { "Cache-Control": "private, no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const mode = new URL(request.url).searchParams.get("mode") ?? "open";
  if (!["open", "preview"].includes(mode)) return Response.json({ error: "不正な操作です。" }, { status: 400, headers });
  const result = await readLibraryMaterial((await params).id);
  if (!result.ok) {
    if (mode === "preview") return Response.json({ error: "この資料を利用できません。" }, { status: result.status, headers });
    return new Response('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>資料を開けません</title><main><h1>この資料を利用できません</h1><p>ログイン状態や閲覧権限をご確認ください。資料が非表示になった場合や一時的な接続障害でも、この画面が表示されます。</p><a href="/app/materials">資料一覧に戻る</a></main></html>', { status: result.status, headers: { ...headers, "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; base-uri 'none'; frame-ancestors 'none'" } });
  }
  const checked = validateMaterialMetadata({ ...result.material, department_ids: [], managed_department_id: null });
  if (!checked.ok) return Response.json({ error: "資料のリンクを利用できません。運用担当へご確認ください。" }, { status: 409, headers });
  if (mode === "preview") {
    const src = pdfPreviewUrl(checked.data.file_type, checked.data.file_url);
    if (!src) return Response.json({ error: "この資料は別タブで開いてください。" }, { status: 409, headers });
    return Response.json({ src }, { headers });
  }
  // 外部URLのサーバー取得はしない。クライアント指定URLへのリダイレクトも受け付けない。
  return new Response(null, { status: 303, headers: { ...headers, Location: checked.data.file_url } });
}
