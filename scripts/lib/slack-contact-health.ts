import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database.ts";
import type { SlackContactConfig } from "../../src/features/contact-slack/config.ts";

// 件数だけを取得する。本文、受付コード、相談者IDを監視ログへ出さない。
export async function slackContactHealth(db: SupabaseClient<Database>, now = Date.now()) {
  const active = ["queued", "failed", "closing"];
  const queries = [
    db.from("slack_contact_requests").select("id", { count: "exact", head: true }).in("state", active),
    db.from("slack_contact_requests").select("id", { count: "exact", head: true }).in("state", active).gte("attempts", 5).or(`lease_until.is.null,lease_until.lt.${new Date(now).toISOString()}`),
    db.from("slack_contact_requests").select("id", { count: "exact", head: true }).in("state", active).lt("next_attempt_at", new Date(now - 15 * 60000).toISOString()).or(`lease_until.is.null,lease_until.lt.${new Date(now).toISOString()}`),
    db.from("slack_contact_requests").select("id", { count: "exact", head: true }).eq("state", "waiting").lt("expires_at", new Date(now).toISOString()),
  ];
  const results = await Promise.all(queries);
  if (results.some(r => r.error || r.count === null)) throw new Error("Database health check failed");
  const [pending, exhausted, stalled, expiredUnclaimed] = results.map(r => r.count!);
  return { pending, exhausted, stalled, expiredUnclaimed, needsAttention: exhausted > 0 || stalled > 0 };
}

// 接続と担当者の確認だけ。チャンネル作成・招待・投稿APIは呼ばない。
export async function verifySlackContact(config: SlackContactConfig, request: typeof fetch = fetch) {
  async function read(method: string, data: Record<string, string> = {}) {
    const response = await request(`https://slack.com/api/${method}`, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { Authorization: `Bearer ${config.botToken}`, "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Slack connection check failed");
    const result = await response.json();
    if (!result.ok) throw new Error("Slack connection check failed");
    return { result, scopes: response.headers.get("x-oauth-scopes")?.split(",").map(s => s.trim()) ?? [] };
  }
  const { result: auth, scopes } = await read("auth.test");
  if (auth.team_id !== config.team || !/^U[A-Z0-9]{8,}$/.test(auth.user_id ?? "")) throw new Error("Slack workspace check failed");
  const required = ["commands", "groups:write", "groups:read", "chat:write", "users:read"];
  if (required.some(s => !scopes.includes(s))) throw new Error("Slack scopes could not be confirmed");
  for (const id of config.staff) {
    const { result } = await read("users.info", { user: id });
    const user = result.user;
    if (!user || user.id !== id || user.team_id !== config.team || user.deleted || user.is_bot || user.is_app_user || id === auth.user_id) throw new Error("Slack staff check failed");
  }
  return { workspaceVerified: true, scopesVerified: true, staffVerified: config.staff.length };
}
