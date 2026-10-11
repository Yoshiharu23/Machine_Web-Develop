import { randomUUID } from "node:crypto";
import Link from "next/link";
import type { Activity } from "@/types/database";
import { currentMember } from "@/lib/auth/member";
import { AttendanceForm } from "./attendance-form";
import { eventDate } from "./validation";
import styles from "./events.module.css";
export async function AttendanceManagement({ activity, query, page, historyPage }: { activity: Activity; query: string; page: number; historyPage: number }) {
  const auth = await currentMember();
  if (!auth.ok) return null;
  const ended = new Date().getTime() >= Date.parse(activity.ends_at);
  const [candidates, history] = await Promise.all([
    ended ? auth.client.rpc("attendance_states", { target: activity.id, manage: true, keyword: query, page_number: page }).abortSignal(AbortSignal.timeout(10_000)) : Promise.resolve(null),
    auth.client.from("attendance_audit").select("*", { count: "exact" }).eq("activity_id", activity.id).order("occurred_at", { ascending: false }).order("id").range((historyPage - 1) * 20, historyPage * 20 - 1).abortSignal(AbortSignal.timeout(10_000)),
  ]);
  const base = `/app/manage/events/${activity.id}`;
  return <section className={styles.history} id="attendance-correction" aria-labelledby="attendance-correction-title">
    <h2 id="attendance-correction-title">出席の訂正</h2>
    <p>活動終了までは本人が出席を取り消せます。終了後は担当する運用者が理由を記録して訂正します。出席記録がないことだけで欠席とは判断しません。</p>
    {!ended ? <p>終了時刻以降に訂正フォームを表示します。終了後に再読み込みしてください。</p> : <>
      <form method="get" action={`${base}#attendance-correction`} className={styles.toolbar}><label>表示名で会員を検索<input name="member" maxLength={100} defaultValue={query} /></label><button className="button">検索</button></form>
      <p>出席の追加・時刻修正は活動時間内の時刻を入力してください。中止した活動への追加・時刻修正はできません。</p>
      {candidates?.error ? <p role="status">訂正対象を読み込めません。再読み込みしてください。</p> : <div className={styles.list}>
        {!candidates?.data?.items.length && <p>該当する会員はいません。</p>}
        {candidates?.data?.items.map((m) => <article className={styles.card} key={m.member_id} aria-label={`出席訂正：${m.display_name}`}>
          <h3>{m.display_name}</h3><p>会員ID：{m.member_id}</p><p>{m.attended_at ? `出席済み · ${eventDate(m.attended_at)}` : "出席記録なし"}</p>
          <details><summary>{m.display_name}の出席を訂正</summary><AttendanceForm key={`${m.member_id}:${m.revision}`} target={activity.id} memberId={m.member_id} revision={m.revision} requestId={randomUUID()} operation="correct" attendedAt={m.attended_at} /></details>
        </article>)}
      </div>}
      <nav className={styles.toolbar} aria-label="訂正対象のページ">{page > 1 && <Link href={`${base}?member=${encodeURIComponent(query)}&membersPage=${page - 1}#attendance-correction`}>前の会員</Link>}{(candidates?.data?.total ?? 0) > page * 20 && <Link href={`${base}?member=${encodeURIComponent(query)}&membersPage=${page + 1}#attendance-correction`}>次の会員</Link>}</nav>
    </>}
    <h2 id="attendance-history">出席の変更履歴</h2>
    {history.error ? <p role="status">出席の履歴を読み込めませんでした。</p> : <>
      {!history.data?.length && <p>変更履歴はありません。導入前の出席操作は遡って記録されません。</p>}
      <div className={styles.list}>{history.data?.map((h) => <article key={h.id} className={styles.card}>
        <h3>{h.operation === "attend" ? "本人の出席" : h.operation === "cancel" ? "本人の取消" : "運用者の訂正"} · {eventDate(h.occurred_at)}</h3>
        <p>対象会員ID：{h.member_id}</p><p>実行者ID：{h.actor_id}</p><p className={styles.details}>理由：{h.reason}</p>
        <p>変更前：{h.before_attended_at ? eventDate(h.before_attended_at) : "出席記録なし"}</p><p>変更後：{h.after_attended_at ? eventDate(h.after_attended_at) : "出席記録なし"}</p>
      </article>)}</div>
      <nav className={styles.toolbar} aria-label="出席履歴のページ">{historyPage > 1 && <Link href={`${base}?attendanceHistory=${historyPage - 1}#attendance-history`}>前の出席履歴</Link>}{(history.count ?? 0) > historyPage * 20 && <Link href={`${base}?attendanceHistory=${historyPage + 1}#attendance-history`}>次の出席履歴</Link>}</nav>
    </>}
  </section>;
}
