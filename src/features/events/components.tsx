import { randomUUID } from "node:crypto";
import { ActivityEditor } from "./editor";
import type { Activity } from "@/types/database";
import type { Workspace } from "@/lib/auth/workspace";
import { managedDepartments } from "@/features/workspace/permissions";
import styles from "./events.module.css";
export function EventMessage({ code }: { code?: string }) {
  const messages: Record<string, string> = { "attendance-cancelled": "出席を取り消しました。", "attendance-corrected": "出席を訂正しました。", attended: "出席を記録しました。", saved: "活動を保存しました。", invalid: "入力内容をご確認ください。終了は開始より後の日時を指定してください。", closed: "出席を記録できませんでした。受付時間・活動の中止・所属をご確認ください。", unavailable: "現在接続できません。時間をおいて再読み込みしてください。", failed: "保存できませんでした。担当範囲と接続状況を確認して再度入力してください。" };
  return code && messages[code] ? <p role="status" className={styles.message}>{messages[code]}</p> : null;
}
export function ActivityForm({ activity, workspace }: { activity?: Activity; workspace: Workspace }) {
  return <ActivityEditor key={`${activity?.id ?? "new"}:${activity?.revision ?? 0}`} activity={activity} choices={managedDepartments(workspace)} lead={workspace.roles.includes("operations_lead")} target={activity?.id ?? randomUUID()} requestId={randomUUID()} />;
}
export function ActivityLocation({ location }: { location: string }) {
  return <p className={styles.location}>場所：{location.trim() || "未定"}</p>;
}
