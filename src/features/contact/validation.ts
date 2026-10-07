export const contactCategories = {
  membership: "入会について",
  account: "ログイン・アカウント",
  problem: "サイトの不具合",
  activities: "活動について",
  other: "その他",
} as const;
export type ContactCategory = keyof typeof contactCategories;
export type ContactInput = { email: string; category: ContactCategory; nickname: string; body: string };
export type ContactErrors = Partial<Record<keyof ContactInput, string>>;
// PostgreSQL char_lengthと合わせてUnicodeコードポイントで数える。
export const contactLength = (value: string) => Array.from(value).length;
export function validateContact(input: Record<string, unknown>):
  { ok: true; value: ContactInput } | { ok: false; errors: ContactErrors } {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const category = typeof input.category === "string" ? input.category : "";
  const nickname = typeof input.nickname === "string" ? input.nickname.trim() : "";
  const body = typeof input.body === "string" ? input.body.replace(/\r\n?/g, "\n") : "";
  const errors: ContactErrors = {};
  if (contactLength(email) > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "メールアドレスを確認してください。";
  if (!Object.hasOwn(contactCategories, category)) errors.category = "問い合わせ種別を選んでください。";
  if (input.nickname != null && typeof input.nickname !== "string" || contactLength(nickname) > 80) errors.nickname = "呼び名は80文字以内で入力してください。";
  if (!body.trim() || contactLength(body) > 3000) errors.body = "本文は1〜3,000文字で入力してください。";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { email, category: category as ContactCategory, nickname, body } };
}
