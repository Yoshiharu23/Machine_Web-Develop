import Link from "next/link";
import type { Activity } from "@/types/database";
import { currentMember } from "@/lib/auth/member";
import { eventDate } from "./validation";
import styles from "./events.module.css";

function Snapshot({ activity }: { activity: Activity }) {
  return <><p>{activity.title} · {activity.visibility === "public" ? "一般公開" : "会員限定"} · {activity.cancelled ? "中止" : "開催"} · 版 {activity.revision}</p>
    <p>{eventDate(activity.starts_at)} ～ {eventDate(activity.ends_at)}</p><p>場所：{activity.location || "未定"}</p><p className={styles.details}>案内：{activity.description || "なし"}</p></>;
}
export async function ActivityHistory({ id, page }: { id: string; page: number }) {
  const auth = await currentMember();
  if (!auth.ok) return null;
  const { data, error, count } = await auth.client.from("activity_audit").select("*", { count: "exact" }).eq("activity_id", id)
    .order("occurred_at", { ascending: false }).order("id").range((page - 1) * 20, page * 20 - 1).abortSignal(AbortSignal.timeout(10_000));
  const labels = { create: "登録", update: "変更", cancel: "中止", restore: "開催に戻す" };
  return <section className={styles.history} aria-labelledby="history-title"><h2 id="history-title">操作履歴</h2>
    {error ? <p role="status">履歴を取得できませんでした。再読み込みしてください。</p> : <>
      {!data?.length && <p>操作履歴はありません。この機能の導入前の変更は記録されていません。</p>}
      <div className={styles.list}>{data?.map((entry) => <article className={styles.card} key={entry.id}>
        <h3>{labels[entry.action]} · {eventDate(entry.occurred_at)}</h3><p className={styles.details}>理由：{entry.reason}</p><p>実行者ID：{entry.actor_id}</p>
        <details><summary>変更前後を確認</summary>{entry.before_state && <><h4>変更前</h4><Snapshot activity={entry.before_state} /></>}<h4>変更後</h4><Snapshot activity={entry.after_state} /></details>
      </article>)}</div>
      <nav className={styles.toolbar} aria-label="操作履歴のページ">{page > 1 && <Link href={`/app/manage/events/${id}?history=${page - 1}#history-title`}>前の履歴</Link>}{(count ?? 0) > page * 20 && <Link href={`/app/manage/events/${id}?history=${page + 1}#history-title`}>次の履歴</Link>}</nav>
    </>}
  </section>;
}
