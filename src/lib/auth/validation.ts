import { productionOrigin } from "../deployment/production.ts";

export function validEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function stagingOrigin(value: string | undefined) {
  if (!value) throw new Error("Staging origin is required");
  let url: URL;
  try { url = new URL(value); } catch { throw new Error("Invalid staging origin"); }
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.origin !== value
    || !url.hostname.includes(".") || /[\s*]/.test(value) || ["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Invalid staging origin");
  return url.origin;
}

export function callbackOrigin(origin: string | null, config = {
  environment: process.env.NEXT_PUBLIC_APP_ENV ?? "local", appOrigin: process.env.APP_ORIGIN,
}) {
  // 任意のHost・Preview URL・ワイルドカードを認証の戻り先に使わない。
  const allowed = config.environment === "local" ? ["http://localhost:3000", "http://127.0.0.1:3000", "http://127.0.0.1:3100"]
    : config.environment === "staging" ? [stagingOrigin(config.appOrigin)]
    : config.environment === "production" && config.appOrigin === productionOrigin ? [productionOrigin] : [];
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
