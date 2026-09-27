import Link from "next/link";

// 掲載先が確定したら、この共通部品から案内する。未確定の連絡先や招待URLは公開しない。
export function ContactDetails() {
  return <>
    <p><strong>窓口準備中</strong></p>
    <p>現在、お問い合わせ先を準備しています。受付を開始しましたら、このページでご案内します。</p>
    <p>招待済みの方は、<Link href="/login">会員ログイン</Link>をご利用ください。パスワードを忘れた場合は、<Link href="/auth/recover">再設定メールを送信</Link>できます。</p>
  </>;
}
