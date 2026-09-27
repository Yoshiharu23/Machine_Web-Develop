export function validEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function callbackOrigin(origin: string | null) {
  // 開発環境のみ。任意のHost/next/redirect_toをメールや遷移先に使わない。
  const allowed = ["http://localhost:3000", "http://127.0.0.1:3000", "http://127.0.0.1:3100"];
  if (!origin || !allowed.includes(origin)) throw new Error("Invalid origin");
  return origin;
}

export const authMessages: Record<string, string> = {
  credentials: "メールアドレスまたはパスワードを確認してください。",
  unavailable: "現在接続できません。時間をおいて、もう一度お試しください。",
  denied: "会員ページを利用できません。会員資格について運用責任者にお問い合わせください。",
  invalid: "リンクの期限が切れているか、すでに使用されています。再設定メールを再送してください。招待は運用責任者に再送を依頼できます。",
  sent: "登録がある場合は再設定メールを送信しました。届かない場合は迷惑メールを確認し、時間をおいて再送してください。",
  send: "メールを送信できませんでした。時間をおいて再送してください。繰り返す場合は運用責任者にお問い合わせください。",
  password: "パスワードは12文字以上で入力し、確認欄と一致させてください。",
  saved: "パスワードを設定しました。新しいパスワードでログインしてください。",
  logout: "ログアウトしました。",
};
