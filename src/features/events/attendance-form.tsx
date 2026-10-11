"use client";
import { useActionState, useState } from "react";
import { changeAttendance } from "./attendance-actions";
import { localDateTime } from "./validation";
import { SubmitButton } from "./submit-button";
import styles from "./events.module.css";
export function AttendanceForm({ target, memberId, revision, requestId, operation, attendedAt }: {
  target: string; memberId: string; revision: number; requestId: string; operation: "attend" | "cancel" | "correct"; attendedAt?: string | null;
}) {
  const [result, action] = useActionState(changeAttendance, { error: "", success: "" });
  const [state, setState] = useState(attendedAt ? "present" : "absent");
  const [time, setTime] = useState(attendedAt ? localDateTime(attendedAt) : "");
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  return <form action={action} className={styles.form}>
    {result.error && <div role="alert"><p>{result.error}</p><a href={operation === "correct" ? `/app/manage/events/${target}#attendance-correction` : "/app/events"}>最新の記録を読み直す</a></div>}
    {result.success && <p role="status">{result.success}</p>}
    <input type="hidden" name="activity_id" value={target} /><input type="hidden" name="member_id" value={memberId} />
    <input type="hidden" name="revision" value={revision} /><input type="hidden" name="request_id" value={requestId} /><input type="hidden" name="operation" value={operation} />
    {operation === "correct" && <>
      <label>訂正後の状態<select name="state" value={state} onChange={(e) => setState(e.target.value)}><option value="absent">出席記録なし（取消）</option><option value="present">出席あり（追加・時刻修正）</option></select></label>
      {state === "present" && <label>出席時刻（日本時間）<input type="datetime-local" name="attended_at" required value={time} onChange={(e) => setTime(e.target.value)} /></label>}
      <label>訂正理由<textarea name="reason" required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
    </>}
    {operation === "cancel" && <label className={styles.checkbox}><input type="checkbox" required checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />誤って記録した出席を取り消します</label>}
    <SubmitButton>{operation === "attend" ? "出席する" : operation === "cancel" ? "出席を取り消す" : "出席を訂正する"}</SubmitButton>
  </form>;
}
