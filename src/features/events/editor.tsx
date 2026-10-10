"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import type { Activity } from "@/types/database";
import { departments } from "@/features/departments/data";
import { saveActivity } from "./actions";
import { localDateTime } from "./validation";
import { SubmitButton } from "./submit-button";
import styles from "./events.module.css";
export function ActivityEditor({ activity, choices, lead, target, requestId }: {
  activity?: Activity; choices: readonly { id: string; name: string }[]; lead: boolean; target: string; requestId: string;
}) {
  const [state, action] = useActionState(saveActivity, { error: "" });
  const [fields, setFields] = useState({
    title: activity?.title ?? "", department_id: activity?.department_id ?? (lead ? "" : choices[0]?.id ?? ""),
    starts_at: activity ? localDateTime(activity.starts_at) : "", ends_at: activity ? localDateTime(activity.ends_at) : "",
    location: activity?.location ?? "", description: activity?.description ?? "", visibility: activity?.visibility ?? "members",
    cancelled: activity?.cancelled ?? false, reason: activity ? "" : "新規登録",
  });
  const field = (key: "title" | "department_id" | "starts_at" | "ends_at" | "location" | "description" | "visibility" | "reason") => ({
    value: fields[key], onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setFields((previous) => ({ ...previous, [key]: event.target.value })),
  });
  return <form action={action} className={styles.form}>
    {state.error && <div role="alert" className={styles.message}><p>{state.error}</p><a href={activity ? `/app/manage/events/${activity.id}` : "/app/manage/events/new"}>最新の内容を読み直す</a></div>}
    <input type="hidden" name="activity_id" value={target} /><input type="hidden" name="request_id" value={requestId} />
    <input type="hidden" name="revision" value={activity?.revision ?? 0} />
    <label>活動名<input name="title" required maxLength={120} {...field("title")} /></label>
    {activity ? <><p>対象：{departments.find((d) => d.id === activity.department_id)?.name ?? "全部門共通"}（登録後は変更できません）</p><input type="hidden" name="department_id" value={activity.department_id ?? ""} /></> : <label>対象部門<select name="department_id" {...field("department_id")}>
      {lead && <option value="">全部門共通</option>}{choices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
    </select></label>}
    <label>開始日時（日本時間）<input type="datetime-local" name="starts_at" required {...field("starts_at")} /></label>
    <label>終了日時（日本時間）<input type="datetime-local" name="ends_at" required {...field("ends_at")} /></label>
    <p>開始から終了まで出席を受け付けます。記録済みの出席時刻は、活動の編集や中止でも保持されます。</p>
    <label>場所<input name="location" maxLength={200} {...field("location")} placeholder="例：アクロスウィング アドバンスラーニングルーム" aria-describedby="activity-location-help" /></label>
    <p id="activity-location-help">建物名・教室名などを200文字以内で記入してください。決まっていない場合は空欄にすると「未定」と表示されます。施設の予約が必要な場合は、別途予約してから場所を記入してください。</p>
    <label>案内<textarea name="description" maxLength={2000} {...field("description")} /></label>
    <label>公開範囲<select name="visibility" {...field("visibility")} aria-describedby="activity-public-help"><option value="members">会員限定（所属・担当範囲内）</option><option value="public">一般公開</option></select></label>
    <p id="activity-public-help">一般公開すると、活動名・対象部門・日時・場所・中止状況を公開予定に掲載します。案内文・出席者・操作履歴は公開しません。公開前に個人情報や非公開の場所を含まないか確認してください。</p>
    <label className={styles.checkbox}><input type="checkbox" name="cancelled" checked={fields.cancelled} onChange={(event) => setFields((previous) => ({ ...previous, cancelled: event.target.checked }))} />この活動を中止する</label>
    <label>変更理由<textarea name="reason" required maxLength={500} {...field("reason")} placeholder="例：教室変更のため、場所を更新" /></label>
    <SubmitButton>{activity ? "活動を保存" : "活動を登録"}</SubmitButton><Link href="/app/manage/events" prefetch={false}>活動管理に戻る</Link>
  </form>;
}
