import { randomUUID } from "node:crypto";
import { AttendanceForm } from "@/features/events/attendance-form";
import type { Metadata } from "next";
import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { currentMember } from "@/lib/auth/member";
import { departments } from "@/features/departments/data";
import { managedDepartments } from "@/features/workspace/permissions";
import { ActivityLocation, EventMessage } from "@/features/events/components";
import { attendanceState, eventDate } from "@/features/events/validation";
import styles from "@/features/events/events.module.css";
import workspaceStyles from "@/components/workspace/workspace.module.css";
export const metadata: Metadata = { title: "活動・出席" };
export default async function EventsPage({ searchParams }: { searchParams: Promise<{ page?: string; past?: string; message?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, Math.min(10000, Number.parseInt(params.page ?? "1", 10) || 1));
  const past = params.past === "1";
  return <WorkspacePage path="/app/events">{async (workspace) => {
    const auth = await currentMember();
    if (!auth.ok) return <StatePanel title="活動を読み込めません"><p>再読み込みしてお試しください。</p></StatePanel>;
    const now = new Date();
    let query = auth.client.from("activities").select("*", { count: "exact" }).order("starts_at", { ascending: !past }).order("id");
    query = past ? query.lte("ends_at", now.toISOString()) : query.gt("ends_at", now.toISOString());
    const result = await query.range((page - 1) * 20, page * 20 - 1);
    const attendance = result.data?.length ? await auth.client.rpc("my_attendance_states", { targets: result.data.map((a) => a.id) }) : { data: [], error: null };
    if (result.error || attendance.error) return <StatePanel title="活動を読み込めません"><p>時間をおいて再読み込みしてください。</p></StatePanel>;
    const recorded = new Map(attendance.data?.map((a) => [a.activity_id, a]));
    const pageHref = (n: number) => `/app/events?past=${past ? "1" : "0"}&page=${n}`;
    return <>
      <header className={workspaceStyles.intro}><p className="eyebrow">ACTIVITIES</p><h1>活動・出席</h1><p>活動に出席したら「出席する」を押してください。受付時間は活動の開始から終了までです。</p></header>
      <EventMessage code={params.message} />
      <nav className={styles.toolbar} aria-label="活動の表示"><Link href="/app/events" aria-current={!past ? "page" : undefined}>これからの活動</Link><Link href="/app/events?past=1" aria-current={past ? "page" : undefined}>過去の活動</Link>{managedDepartments(workspace).length > 0 && <Link href="/app/manage/events">活動管理へ</Link>}</nav>
      <p>日時はすべて日本時間です。出席は自己申告で記録されます。</p>
      {!result.data?.length && <StatePanel title="掲載されている活動はありません"><p>活動が登録されると、ここから出席を記録できます。</p></StatePanel>}
      <div className={styles.list}>{result.data?.map((a) => {
        const state = attendanceState(a, now.getTime()), own = recorded.get(a.id), at = own?.attended_at;
        return <article key={a.id} id={`activity-${a.id}`} className={styles.card} aria-label={a.title}>
          <p className="eyebrow">{departments.find((d) => d.id === a.department_id)?.name ?? "全部門共通"}</p><h2>{a.title}</h2>
          <p>{eventDate(a.starts_at)} ～ {eventDate(a.ends_at)}</p><ActivityLocation location={a.location} />{a.description && <p className={styles.details}>{a.description}</p>}
          <p className={styles.status}>{state}</p>
          {at ? <><p className={styles.status}>出席済み · {eventDate(at)}</p>{now.getTime() < Date.parse(a.ends_at)
            ? <AttendanceForm key={`${a.id}:${own?.revision}`} target={a.id} memberId={auth.member.id} revision={own?.revision ?? 0} requestId={randomUUID()} operation="cancel" />
            : <p>終了後の訂正は運用担当者へ依頼してください。</p>}</>
            : state === "出席受付中" ? <AttendanceForm key={`${a.id}:${own?.revision}`} target={a.id} memberId={auth.member.id} revision={own?.revision ?? 0} requestId={randomUUID()} operation="attend" />
            : <p>{state === "中止" ? "この活動は中止されました。" : state === "受付前" ? "開始時刻になったら、このページを再読み込みしてください。" : "出席の受付は終了しました。"}</p>}

        </article>;
      })}</div>
      <nav className={styles.toolbar} aria-label="活動のページ">{page > 1 && <Link href={pageHref(page - 1)}>前のページ</Link>}{(result.count ?? 0) > page * 20 && <Link href={pageHref(page + 1)}>次のページ</Link>}</nav>
    </>;
  }}</WorkspacePage>;
}
