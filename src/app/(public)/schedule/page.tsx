import type { Metadata } from "next";
import Link from "next/link";
import { publicSchedule } from "@/features/events/schedule";
import { eventDate } from "@/features/events/validation";
import { departments } from "@/features/departments/data";
import styles from "@/components/public/site.module.css";
import events from "@/features/events/events.module.css";

export const metadata: Metadata = { title: "公開の活動予定", description: "一般公開しているマシンエコノミクスの活動予定。日時・場所・開催状況をご確認いただけます。" };
export const dynamic = "force-dynamic";
export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ past?: string; page?: string }> }) {
  const params = await searchParams;
  const past = params.past === "1", page = Math.max(1, Math.min(10000, Number.parseInt(params.page ?? "1", 10) || 1));
  const result = await publicSchedule(past, page), now = Date.now();
  const href = (n: number) => `/schedule?past=${past ? 1 : 0}&page=${n}`;
  return <main id="main-content" tabIndex={-1}>
    <header data-reveal className={styles.pageHeader}>
      <nav aria-label="パンくず" className={styles.breadcrumb}><Link href="/activities">活動と実績</Link><span>/</span><span>公開の活動予定</span></nav>
      <p className={styles.eyebrow}>これから、ここで。</p><h1>公開の活動予定</h1>
      <p className={styles.intro}>一般公開している活動の日時・場所をご案内します。会員向けの案内や出席の記録は、ログイン後の「活動・出席」からご確認ください。</p>
      <nav className={events.toolbar} aria-label="予定の表示"><Link href="/schedule" aria-current={!past ? "page" : undefined}>これからの活動</Link><Link href="/schedule?past=1" aria-current={past ? "page" : undefined}>過去の活動</Link><Link href="/app/events" prefetch={false}>会員の活動・出席へ</Link></nav>
    </header>
    <section className={styles.section} aria-label="公開活動一覧">
      <p>日時はすべて日本時間です。公開予定への掲載は、一般参加の募集を意味するものではありません。</p>
      {result === null ? <p role="status">公開予定を読み込めませんでした。時間をおいて再読み込みしてください。</p> : <>
        {!result.items.length && <p>掲載されている公開活動はありません。</p>}
        <div className={events.list}>{result.items.map((a) => <article className={events.card} key={a.id} id={`activity-${a.id}`} aria-label={a.title}>
          <p className="eyebrow">{departments.find((d) => d.id === a.department_id)?.name ?? "全部門共通"}</p><h2>{a.title}</h2>
          <p>{eventDate(a.starts_at)} ～ {eventDate(a.ends_at)}</p><p className={events.location}>場所：{a.location.trim() || "未定"}</p>
          <p className={events.status}>{a.cancelled ? "中止" : now >= Date.parse(a.ends_at) ? "終了" : now >= Date.parse(a.starts_at) ? "開催中" : "開催予定"}</p>
        </article>)}</div>
        <nav className={events.toolbar} aria-label="公開予定のページ">{page > 1 && <Link href={href(page - 1)}>前のページ</Link>}{result.total > page * 20 && <Link href={href(page + 1)}>次のページ</Link>}</nav>
      </>}
    </section>
  </main>;
}
