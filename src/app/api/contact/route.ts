import { slackContactConfig } from "@/features/contact-slack/config";
import { POST as slackPost } from "./slack/route";
// #60の本人確認・濫用対策と#47の公開判断が揃うまで受付を閉じる。
// 本文を読み取ったり、ログ・DB・通知先へ流したりしない。
export async function POST(request: Request) {
  if (slackContactConfig(process.env)) return slackPost(request);
  return Response.json({ code: "contact_not_ready", message: "お問い合わせ窓口は準備中です。" }, {
    status: 503, headers: { "Cache-Control": "no-store" },
  });
}
