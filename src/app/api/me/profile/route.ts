import { currentMember } from "@/lib/auth/member";
import { callbackOrigin } from "@/lib/auth/validation";
import { parseProfile, profileFields } from "@/features/profile/validation";

export async function PATCH(request: Request) {
  const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
  try {
    const origin = callbackOrigin(request.headers.get("origin"));
    if (new URL(origin).host !== request.headers.get("host")) throw new Error("Origin mismatch");
  } catch { return reply({ error: "不正なリクエストです。", code: "INVALID_ORIGIN" }, 403); }
  const auth = await currentMember();
  if (!auth.ok) return reply({ error: "アクセスできません。" }, auth.status);
  let value: unknown;
  try { value = await request.json(); } catch { return reply({ error: "入力が不正です。" }, 400); }
  const profile = parseProfile(value);
  if (!profile) return reply({ error: "大学・学部・学科は100文字以内で、学年は選択肢から指定してください。" }, 400);
  try {
    // 所属・役割・会員IDは入力から受け取らない。空欄はnullとして消去できる。
    const { data, error } = await auth.client.from("member_profiles").upsert({ member_id: auth.member.id, ...profile })
      .select(profileFields).abortSignal(AbortSignal.timeout(10_000)).single();
    if (error || !data) return reply({ error: "保存できませんでした。" }, error?.code === "42501" ? 403 : 503);
    return reply(data);
  } catch { return reply({ error: "保存できませんでした。" }, 503); }
}
