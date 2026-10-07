import { slackContactConfig } from "@/features/contact-slack/config";
import { boundedBody, claimDigest, validSlackSignature } from "@/features/contact-slack/security";
import { slackContactDb } from "@/lib/contact-slack/db";
const reply = (text: string, status = 200) => Response.json({ response_type: "ephemeral", text }, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  const config = slackContactConfig(process.env); if (!config) return reply("現在受付を停止しています。", 503);
  try {
    const raw = await boundedBody(request);
    if (!validSlackSignature(raw, request.headers.get("x-slack-request-timestamp"), request.headers.get("x-slack-signature"), config.signingSecret)) return reply("確認できませんでした。", 401);
    const p = new URLSearchParams(raw);
    if (p.get("team_id") !== config.team || p.get("api_app_id") !== config.app) return reply("確認できませんでした。", 403);
    if (p.get("command") === "/soudan-close") {
      const actor = p.get("user_id") ?? "", channel = p.get("channel_id") ?? "";
      if (!config.staff.includes(actor) || !/^[CG][A-Z0-9]{8,}$/.test(channel)) return reply("終了操作は担当者だけが使えます。");
      if (p.get("text")?.trim() !== "確認") return reply("相談が終わったら、このチャンネルで /soudan-close 確認 と入力してください。チャンネルをアーカイブします。完全削除とアカウント無効化は管理者が行います。");
      const r = await slackContactDb(config).rpc("close_slack_contact", { channel, actor });
      return reply(r.error || !r.data ? "このチャンネルの終了を確認できませんでした。" : "終了を受け付けました。まもなくアーカイブします。完全削除は管理者が行ってください。");
    }
    if (p.get("command") !== "/soudan") return reply("確認できませんでした。", 403);
    const user = p.get("user_id") ?? "", code = p.get("text")?.trim().toLowerCase() ?? "";
    if (!/^U[A-Z0-9]{8,}$/.test(user) || !/^[a-f0-9]{24}$/.test(code)) return reply("フォームの受付画面にある /soudan から始まる文字列をコピーして入力してください。");
    if (config.staff.includes(user)) return reply("この受付は相談者用です。担当者とは別のテストアカウントを使ってください。");
    const r = await slackContactDb(config).rpc("claim_slack_contact", { claim_hash: claimDigest(code), slack_user: user });
    if (r.error) return reply("接続できませんでした。少し待って同じコマンドをお試しください。");
    const data = r.data as { state?: string; channel_id?: string; error?: string };
    if (data.error) return reply(data.error === "active_request" ? "進行中の相談があります。既存の専用チャンネルをご利用ください。" : "受付コードを確認できません。期限切れや使用済みの場合はフォームからやり直してください。");
    if (data.state === "ready" && data.channel_id && /^[CG][A-Z0-9]{8,}$/.test(data.channel_id)) return reply(`専用チャンネルを開いてください：<#${data.channel_id}>`);
    if (data.state === "failed") return reply("チャンネルの準備に時間がかかっています。少し待って同じコマンドで確認してください。");
    return reply("専用チャンネルを準備しています。追加されたチャンネルでお話しください。見つからない場合は、少し待って同じコマンドを入力してください。");
  } catch { return reply("現在接続できません。少し待ってお試しください。", 503); }
}
