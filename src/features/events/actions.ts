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
export async function saveActivity(form: FormData) {
  const id = String(form.get("activity_id") ?? "");
  const back = id && validActivityId(id) ? `/app/manage/events/${id}` : "/app/manage/events/new";
  const input = parseActivity(form);
  if (!input || (id && !validActivityId(id))) redirect(`${back}?message=invalid`);
  const member = await currentMember();
  if (!member.ok) redirect(member.status === 503 ? `${back}?message=unavailable` : "/login?message=denied");
  let savedId = "";
  try {
    // 更新時は部門を変更しない。RLSが現在の担当範囲を確認する。
    const { department_id, ...changes } = input;
    const query = id ? member.client.from("activities").update(changes).eq("id", id) : member.client.from("activities").insert({ ...changes, department_id });
    const result = await query.select("id").abortSignal(AbortSignal.timeout(10_000)).single();
    if (!result.error) savedId = result.data!.id;
  } catch { /* DBの詳細は公開しない。 */ }
  if (!savedId) redirect(`${back}?message=failed`);
  revalidatePath("/app/events"); revalidatePath("/app/manage/events");
  redirect(`/app/manage/events/${savedId}?message=saved`);
}
