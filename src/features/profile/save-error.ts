// サーバー由来の任意の文言は表示せず、既知のエラーコードだけを案内に変換する。
export function profileForbiddenMessage(body: unknown): string {
  if (body && typeof body === "object" && "code" in body && body.code === "INVALID_ORIGIN") {
    return "このURLからは保存できません。正式なサイトURLで開き直してください。解決しない場合は運用担当者にお問い合わせください。";
  }
  return "現在このアカウントでは変更できません。会員資格をご確認ください。";
}
