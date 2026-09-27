import { readFileSync } from "node:fs";
import { localClients } from "./lib/local-supabase.ts";
import { callbackOrigin, validEmail } from "../src/lib/auth/validation.ts";

// 秘密キーや個人情報を引数・標準出力へ出さない。入力はgitignoredのローカルJSON。
// このCLIはローカル環境専用。本番接続・本番の権限付与は行わない。
export async function manageAccess(path: string) {
  const input = JSON.parse(readFileSync(path, "utf8"));
  const { admin } = localClients();
  if (!input || typeof input.reason !== "string" || !input.reason.trim() || input.reason.length > 500) throw new Error("変更理由を1〜500文字で指定してください。");
  if (input.action === "configure") {
    if (typeof input.member_id !== "string" || typeof input.display_name !== "string" || !["active", "suspended", "withdrawn"].includes(input.status) || !Array.isArray(input.departments) || !Array.isArray(input.scopes) || ![null, "operator", "operations_lead"].includes(input.role)) throw new Error("設定項目を確認してください。");
    const result = await admin.rpc("configure_member", {
      member_id: input.member_id, display_name: input.display_name, member_status: input.status,
      departments: input.departments, operation_role: input.role, scopes: input.scopes, reason: input.reason,
    });
    if (result.error) throw new Error("権限を変更できませんでした。入力とDB制約を確認してください。");
  } else if (input.action === "invite" || input.action === "resend") {
    if (typeof input.email !== "string" || !validEmail(input.email) || typeof input.display_name !== "string" || !input.display_name.trim() || input.display_name.length > 80) throw new Error("招待先と表示名を確認してください。");
    const origin = callbackOrigin(input.origin);
    // inviteUserByEmailは未受諾の招待を再送できる。受諾済みは再設定メールを使う。
    const invited = await admin.auth.admin.inviteUserByEmail(input.email, { redirectTo: `${origin}/auth/callback` });
    if (invited.error || !invited.data.user) throw new Error("招待を送信できませんでした。待って再試行してください。受諾済みの場合はパスワード再設定を使ってください。");
    const memberId = invited.data.user.id;
    const existing = await admin.from("members").select("id").eq("id", memberId).maybeSingle();
    if (existing.error) throw new Error("招待送信後の会員確認に失敗しました。再実行してください。");
    if (!existing.data) {
      const configured = await admin.rpc("configure_member", { member_id: memberId, display_name: input.display_name.trim(), member_status: "active", departments: [], operation_role: null, scopes: [], reason: input.reason });
      if (configured.error) throw new Error("招待送信済みですが会員登録が失敗しました。アプリ利用は拒否されます。再実行してください。");
    }
    const audit = await admin.from("access_audit").insert({ actor: "developer:Yoshiharu23", member_id: memberId, action: input.action, reason: input.reason });
    if (audit.error) throw new Error("招待送信後の監査記録に失敗しました。ローカル管理者が確認してください。");
  } else throw new Error("actionはinvite / resend / configureのいずれかです。");
}

if (import.meta.main) {
  try {
    if (process.argv.length !== 3) throw new Error("npm run access:local -- <ローカルJSONファイル> を指定してください。");
    await manageAccess(process.argv[2]);
    console.log("Local access operation completed. No credentials were printed.");
  } catch (error) {
    // JSON構文エラーは入力値を含む可能性があるため表示しない。
    console.error(error instanceof SyntaxError ? "入力JSONを確認してください。" : error instanceof Error ? error.message : "処理に失敗しました。");
    process.exitCode = 1;
  }
}
