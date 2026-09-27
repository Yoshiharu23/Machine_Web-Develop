import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// 共有キャッシュを使わない。セッションやAuthメタデータではなく、現在の会員資格を照合。
export async function currentMember() {
  try {
    const client = await createSupabaseServerClient();
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return { ok: false, status: 401 } as const;
    const member = await client.from("members").select("id,display_name,status").eq("id", user.id).maybeSingle();
    if (member.error) return { ok: false, status: 503 } as const;
    if (!member.data || member.data.status !== "active") return { ok: false, status: 403 } as const;
    return { ok: true, client, member: member.data } as const;
  } catch {
    return { ok: false, status: 503 } as const;
  }
}
