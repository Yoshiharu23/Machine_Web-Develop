import { currentMember } from "@/lib/auth/member";
import { callbackOrigin } from "@/lib/auth/validation";

export async function GET() {
  const result = await currentMember();
  if (!result.ok) return Response.json({ error: "アクセスできません。" }, { status: result.status });
  const { client, member } = result;
  const [departments, roles, scopes] = await Promise.all([
    client.from("department_memberships").select("department_id"),
    client.from("member_operation_roles").select("role"),
    client.from("operator_department_scopes").select("department_id"),
  ]);
  if ([departments, roles, scopes].some(({ error }) => error)) return Response.json({ error: "取得できません。" }, { status: 503 });
  return Response.json({ member, departments: departments.data, roles: roles.data, scopes: scopes.data });
}

export async function PATCH(request: Request) {
  // Next.js内部URLのhostnameに依存せず、許可済みOriginと実際のHostを照合する。
  // 本番のリバースプロキシ対応時も任意のX-Forwarded-Hostを信頼しない。
  try {
    const origin = callbackOrigin(request.headers.get("origin"));
    if (new URL(origin).host !== request.headers.get("host")) throw new Error("Origin mismatch");
  } catch { return Response.json({ error: "不正なリクエストです。", code: "INVALID_ORIGIN" }, { status: 403 }); }
  const result = await currentMember();
  if (!result.ok) return Response.json({ error: "アクセスできません。" }, { status: result.status });
  let body;
  try { body = await request.json(); } catch { return Response.json({ error: "入力が不正です。" }, { status: 400 }); }
  if (!body || Object.keys(body).length !== 1 || typeof body.display_name !== "string" || !body.display_name.trim() || body.display_name.trim().length > 80) {
    return Response.json({ error: "表示名のみ1〜80文字で指定してください。" }, { status: 400 });
  }
  const updated = await result.client.from("members").update({ display_name: body.display_name.trim() }).eq("id", result.member.id).select("id,display_name").maybeSingle();
  if (updated.error || !updated.data) return Response.json({ error: "更新できません。" }, { status: 403 });
  return Response.json(updated.data);
}
