"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentMember } from "@/lib/auth/member";
import { parseActivity, validActivityId } from "./validation";
export async function attendActivity(form: FormData) {
  const id = String(form.get("activity_id") ?? "");
  if (!validActivityId(id)) redirect("/app/events?message=invalid");
  const member = await currentMember();
  if (!member.ok) redirect(member.status === 503 ? "/app/events?message=unavailable" : "/login?message=denied");
  let message = "attended";
  try {
    const { error } = await member.client.rpc("record_attendance", { target: id }).abortSignal(AbortSignal.timeout(10_000));
    if (error) message = ["42501", "22023"].includes(error.code) ? "closed" : "unavailable";
  } catch { message = "unavailable"; }
  revalidatePath("/app/events");
  redirect(`/app/events?message=${message}`);
}
export type ActivitySaveState = { error: string };
export async function saveActivity(_previous: ActivitySaveState, form: FormData): Promise<ActivitySaveState> {
  const id = String(form.get("activity_id") ?? ""), requestId = String(form.get("request_id") ?? "");
  const revision = String(form.get("revision") ?? ""), reason = String(form.get("reason") ?? "").trim();
  const input = parseActivity(form);
  if (!input || !validActivityId(id) || !validActivityId(requestId) || !/^(0|[1-9][0-9]{0,8})$/.test(revision) || !reason || reason.length > 500) {
    return { error: "入力内容をご確認ください。終了は開始より後にし、変更理由を入力してください。" };
  }
  const member = await currentMember();
  if (!member.ok) return { error: "現在保存できません。接続状況とログイン状態を確認してください。" };
  try {
    const result = await member.client.rpc("save_activity", { request_id: requestId, target: id,
      expected_revision: Number(revision), payload: input, reason }).abortSignal(AbortSignal.timeout(10_000));
    if (result.error) {
      if (result.error.code === "40001") return { error: "ほかの人がこの活動を変更しました。入力内容を控え、最新の内容を読み直してから保存してください。" };
      if (result.error.code === "42501") return { error: "この活動を変更する権限がありません。現在の担当範囲をご確認ください。" };
      return { error: "保存できませんでした。入力内容をご確認ください。通信が不安定な場合は同じ内容で再試行してください。" };
    }
  } catch { return { error: "保存結果を確認できませんでした。入力を変えずに再試行できます。" }; }
  for (const path of ["/app", "/app/events", "/app/manage/events", `/app/manage/events/${id}`, "/schedule"]) revalidatePath(path);
  redirect(`/app/manage/events/${id}?message=saved`);
}
