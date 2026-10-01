import { SubmitButton } from "@/components/ui/submit-button";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { requestPassword } from "../actions";

export default async function RecoverPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  return <AuthShell title="パスワードの再設定" message={(await searchParams).message}>
    <p>登録済みのメールアドレスに再設定リンクを送ります。招待メールの再送は運用責任者にご依頼ください。</p>
    <p>メールのリンクは、この画面を開いたものと同じブラウザーで開いてください。</p>
    <form action={requestPassword}>
      <label>メールアドレス<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <SubmitButton>再設定メールを送信</SubmitButton>
    </form>
    <Link href="/login">ログインに戻る</Link>
  </AuthShell>;
}
