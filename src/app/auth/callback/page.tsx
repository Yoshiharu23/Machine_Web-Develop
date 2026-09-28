import { SubmitButton } from "@/components/ui/submit-button";
import { AuthShell } from "@/components/auth-shell";
import { confirmLink } from "../actions";
import Link from "next/link";

export default async function CallbackPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string }> }) {
  const { token_hash, type } = await searchParams;
  const valid = token_hash && /^[a-zA-Z0-9_-]{20,200}$/.test(token_hash) && (type === "invite" || type === "recovery");
  // メールスキャナのGETアクセスではトークンを消費しない。
  return <AuthShell title={type === "invite" ? "招待の受け取り" : "再設定リンクの確認"} message={valid ? undefined : "invalid"}>
    {valid && <form action={confirmLink}>
      <p>続けると、このメールアドレスのパスワードを設定できます。</p>
      <input type="hidden" name="token_hash" value={token_hash} />
      <input type="hidden" name="type" value={type} />
      <SubmitButton>確認して続ける</SubmitButton>
    </form>}
    <Link href="/auth/recover">メールの再送・再設定</Link>
  </AuthShell>;
}
