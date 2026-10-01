import { SubmitButton } from "@/components/ui/submit-button";
import { AuthShell } from "@/components/auth-shell";
import { confirmLink, confirmRecoveryCode } from "../actions";
import Link from "next/link";

export default async function CallbackPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; type?: string; code?: string }> }) {
  const { token_hash, type, code } = await searchParams;
  const validCode = typeof code === "string" && /^[a-zA-Z0-9_-]{20,200}$/.test(code) && !token_hash && !type;
  const validToken = !code && typeof token_hash === "string" && /^[a-zA-Z0-9_-]{20,200}$/.test(token_hash) && (type === "invite" || type === "recovery");
  const valid = validCode || validToken;
  // メールスキャナのGETアクセスではトークンを消費しない。
  return <AuthShell title={type === "invite" ? "招待の受け取り" : "再設定リンクの確認"} message={valid ? undefined : "invalid"}>
    {valid && <form action={validCode ? confirmRecoveryCode : confirmLink}>
      <p>続けると、このメールアドレスのパスワードを設定できます。</p>
      {validCode ? <><p>再設定メールを送信したブラウザーで続けてください。</p><input type="hidden" name="code" value={code} /></> : <>
        <input type="hidden" name="token_hash" value={token_hash} />
        <input type="hidden" name="type" value={type} />
      </>}
      <SubmitButton>確認して続ける</SubmitButton>
    </form>}
    <Link href="/auth/recover">メールの再送・再設定</Link>
  </AuthShell>;
}
