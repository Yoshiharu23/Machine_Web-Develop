import { currentMember } from "@/lib/auth/member";
import { callbackOrigin } from "@/lib/auth/validation";
import { mutationErrors, validateMaterialCommand } from "@/features/materials/management";

export async function POST(request: Request) {
  try {
    if (new URL(callbackOrigin(request.headers.get("origin"))).host !== request.headers.get("host")) throw new Error();
  } catch { return Response.json({ error: "不正なリクエストです。" }, { status: 403 }); }
  const member = await currentMember();
  if (!member.ok) return Response.json({ error: "現在この操作を利用できません。" }, { status: member.status });
  if (!request.headers.get("content-type")?.startsWith("application/json")) return Response.json({ error: mutationErrors.invalid }, { status: 400 });
  let value: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error();
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const next = await reader.read(); if (next.done) break;
      size += next.value.byteLength;
      if (size > 65_536) { await reader.cancel(); return Response.json({ error: "入力が大きすぎます。" }, { status: 413 }); }
      chunks.push(next.value);
    }
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return Response.json({ error: mutationErrors.invalid }, { status: 400 }); }
  const parsed = validateMaterialCommand(value);
  if (!parsed.ok) return Response.json({ error: mutationErrors.invalid, errors: parsed.errors }, { status: 400 });
  const result = await member.client.rpc("mutate_material", parsed.command).abortSignal(AbortSignal.timeout(10_000));
  if (result.error || !result.data || typeof result.data !== "object") return Response.json({ error: "保存結果を確認できません。入力を変えずに再試行できます。" }, { status: 503 });
  const data = result.data as { ok: boolean; code?: string; id?: string; revision?: number };
  if (!data.ok) {
    const code = data.code ?? "invalid";
    const status = code === "forbidden" ? 403 : code === "not_found" ? 404 : ["conflict", "duplicate"].includes(code) ? 409 : 400;
    return Response.json({ error: mutationErrors[code] ?? mutationErrors.invalid }, { status });
  }
  return Response.json({ id: data.id, revision: data.revision });
}
