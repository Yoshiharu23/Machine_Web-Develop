import { SubmitButton } from "@/components/ui/submit-button";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { savePassword } from "../actions";

export default async function PasswordPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  let verified = false;
  try {
    const client = await createSupabaseServerClient();
    verified = Boolean((await client.auth.getUser()).data.user);
  } catch { /* 障害時も未検証として扱う */ }
  if (!verified) redirect("/auth/recover?message=invalid");
  return <AuthShell title="パスワードを設定" message={(await searchParams).message}>
    <p>12文字以上で設定してください。設定後、もう一度ログインします。</p>
    <form action={savePassword}>
      <label>新しいパスワード<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={256} required /></label>
      <label>パスワードの確認<input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={256} required /></label>
      <SubmitButton>パスワードを保存</SubmitButton>
    </form>
  </AuthShell>;
}
