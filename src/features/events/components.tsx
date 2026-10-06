import Link from "next/link";
import type { Activity } from "@/types/database";
import type { Workspace } from "@/lib/auth/workspace";
import { departments } from "@/features/departments/data";
import { managedDepartments } from "@/features/workspace/permissions";
import { saveActivity } from "./actions";
import { localDateTime } from "./validation";
import { SubmitButton } from "./submit-button";
import styles from "./events.module.css";
export function EventMessage({ code }: { code?: string }) {
  const messages: Record<string, string> = { attended: "出席を記録しました。", saved: "活動を保存しました。", invalid: "入力内容をご確認ください。終了は開始より後の日時を指定してください。", closed: "出席を記録できませんでした。受付時間・活動の中止・所属をご確認ください。", unavailable: "現在接続できません。時間をおいて再読み込みしてください。", failed: "保存できませんでした。担当範囲と接続状況を確認して再度入力してください。" };
  return code && messages[code] ? <p role="status" className={styles.message}>{messages[code]}</p> : null;
}
export function ActivityForm({ activity, workspace }: { activity?: Activity; workspace: Workspace }) {
  const choices = managedDepartments(workspace);
  return <form action={saveActivity} className={styles.form}>
    {activity && <input type="hidden" name="activity_id" value={activity.id} />}
    <label>活動名<input name="title" required maxLength={120} defaultValue={activity?.title} /></label>
    {activity ? <><p>対象：{departments.find((d) => d.id === activity.department_id)?.name ?? "全部門共通"}（登録後は変更できません）</p><input type="hidden" name="department_id" value={activity.department_id ?? ""} /></> : <label>対象部門<select name="department_id" defaultValue={workspace.roles.includes("operations_lead") ? "" : choices[0]?.id}>
      {workspace.roles.includes("operations_lead") && <option value="">全部門共通</option>}{choices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
    </select></label>}
    <label>開始日時（日本時間）<input type="datetime-local" name="starts_at" required defaultValue={activity ? localDateTime(activity.starts_at) : undefined} /></label>
    <label>終了日時（日本時間）<input type="datetime-local" name="ends_at" required defaultValue={activity ? localDateTime(activity.ends_at) : undefined} /></label>
    <p>開始から終了まで出席を受け付けます。記録済みの出席時刻は、活動の編集や中止でも保持されます。</p>
    <label>場所<input name="location" maxLength={200} defaultValue={activity?.location} placeholder="例：アクロスウィング アドバンスラーニングルーム" aria-describedby="activity-location-help" /></label>
    <p id="activity-location-help">建物名・教室名などを200文字以内で記入してください。決まっていない場合は空欄にすると「未定」と表示されます。施設の予約が必要な場合は、別途予約してから場所を記入してください。</p>
    <label>案内<textarea name="description" maxLength={2000} defaultValue={activity?.description} /></label>
    <label className={styles.checkbox}><input type="checkbox" name="cancelled" defaultChecked={activity?.cancelled} />この活動を中止する</label>
    <SubmitButton>{activity ? "活動を保存" : "活動を登録"}</SubmitButton><Link href="/app/manage/events" prefetch={false}>活動管理に戻る</Link>
  </form>;
}
export function ActivityLocation({ location }: { location: string }) {
  return <p className={styles.location}>場所：{location.trim() || "未定"}</p>;
}
