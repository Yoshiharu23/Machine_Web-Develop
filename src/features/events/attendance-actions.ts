"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentMember } from "@/lib/auth/member";
import { parseAttendanceChange } from "./attendance-validation";
export async function changeAttendance(_previous: { error: string; success: string }, form: FormData) {
  const input = parseAttendanceChange(form);
  const fail = (error: string) => ({ error, success: "" });
  if (!input) return fail("訂正内容・出席時刻・理由を確認してください。");
  const member = await currentMember();
  if (!member.ok) return fail("ログイン状態と接続状況をご確認ください。");
  try {
    const { error } = await member.client.rpc("change_attendance", input).abortSignal(AbortSignal.timeout(10_000));
    if (error) {
      if (error.code === "40001") return fail("出席記録が変更されています。入力を控え、最新の記録を読み直してください。");
      if (error.code === "42501") return fail("この出席記録を変更する権限がありません。");
      if (error.code === "22023") return fail("変更できません。終了前は本人の取消、終了後は運用者の訂正を利用してください。出席時刻は活動の開始以上・終了未満です。");
      return fail("保存結果を確認できません。同じ内容で再試行してください。");
    }
  } catch { return fail("保存結果を確認できません。同じ内容で再試行してください。"); }
  revalidatePath("/app/events"); revalidatePath(`/app/manage/events/${input.target}`);
  redirect(input.operation === "correct" ? `/app/manage/events/${input.target}?message=attendance-corrected#attendance-correction` : `/app/events?message=${input.operation === "attend" ? "attended" : "attendance-cancelled"}`);
}
