import Link from "next/link";
import { currentMember } from "@/lib/auth/member";
import { ActivityLocation } from "./components";
import { eventDate } from "./validation";
import styles from "./events.module.css";

export async function NextActivities() {
  const auth = await currentMember();
  if (!auth.ok) return null;
  const result = await auth.client.from("activities").select("id,title,starts_at,ends_at,location")
    .eq("cancelled", false).gt("ends_at", new Date().toISOString()).order("starts_at").order("id").limit(3).abortSignal(AbortSignal.timeout(10_000));
  return <section aria-labelledby="next-activities-title" className={styles.nextActivities}>
    <h2 id="next-activities-title">次の活動</h2>
    {result.error ? <p role="status">活動を読み込めませんでした。再読み込みしてください。</p> : !result.data?.length ? <p>これからの活動はまだ登録されていません。</p> : <div className={styles.list}>{result.data.map((a) => <article key={a.id} className={styles.card} aria-label={a.title}>
      <h3><Link href={`/app/events#activity-${a.id}`} prefetch={false}>{a.title}</Link></h3>
      <p>{eventDate(a.starts_at)} ～ {eventDate(a.ends_at)}</p><ActivityLocation location={a.location} />
    </article>)}</div>}
    <p><Link href="/app/events" prefetch={false}>活動・出席の一覧へ →</Link></p>
  </section>;
}
