import { currentMember } from "@/lib/auth/member";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const result = await currentMember();
  if (!result.ok) return Response.json({ error: "アクセスできません。" }, { status: result.status });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "見つかりません。" }, { status: 404 });
  // 利用者自身のクライアントでRLSを必ず通す。管理キーによる代理取得はしない。
  const resource = await result.client.from("access_resources").select("*").eq("id", id).maybeSingle();
  if (resource.error) return Response.json({ error: "取得できません。" }, { status: 503 });
  if (!resource.data) return Response.json({ error: "見つかりません。" }, { status: 404 });
  return Response.json(resource.data);
}
