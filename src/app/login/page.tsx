import { SubmitButton } from "@/components/ui/submit-button";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { login } from "@/app/auth/actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return <AuthShell title="会員ログイン" message={message}>
    <p>招待を受けた会員の方はこちらから。初めての方は招待メールからパスワードを設定してください。</p>
    <form action={login}>
      <label>メールアドレス<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>パスワード<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
      <SubmitButton>ログイン</SubmitButton>
    </form>
    <Link href="/auth/recover">パスワードを忘れた方・メールの再送</Link>
  </AuthShell>;
}
