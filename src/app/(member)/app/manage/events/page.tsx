import Link from "next/link";
import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { currentMember } from "@/lib/auth/member";
import { managedDepartments } from "@/features/workspace/permissions";
import { eventDate, attendanceState } from "@/features/events/validation";
import { ActivityLocation } from "@/features/events/components";
import styles from "@/features/events/events.module.css";
export const metadata: Metadata = { title: "活動管理" };
export default async function ManageEvents({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const page = Math.max(1, Math.min(10000, Number.parseInt(params.page ?? "1", 10) || 1));
  return <WorkspacePage path="/app/manage" allow={(w) => managedDepartments(w).length > 0}>{async (workspace) => {
    const auth = await currentMember();
    if (!auth.ok) return <StatePanel title="活動を読み込めません"><p>再読み込みしてください。</p></StatePanel>;
    let query = auth.client.from("activities").select("*", { count: "exact" }).order("starts_at", { ascending: false }).order("id");
    if (!workspace.roles.includes("operations_lead")) query = query.in("department_id", managedDepartments(workspace).map((d) => d.id));
    const { data, error, count } = await query.range((page - 1) * 20, page * 20 - 1);
    if (error) return <StatePanel title="活動を読み込めません"><p>時間をおいて再読み込みしてください。</p></StatePanel>;
    return <><p className="eyebrow">OPERATIONS</p><h1>活動管理</h1><p>担当する活動の日時・場所・案内・中止と、出席者を確認できます。場所の登録・変更は各活動の編集画面で行います。</p>
      <nav className={styles.toolbar}><Link className="button" href="/app/manage/events/new">活動を登録</Link><Link href="/app/events">会員向けの活動一覧</Link></nav>
      {!data?.length && <p>管理できる活動はまだありません。</p>}
      <div className={styles.list}>{data?.map((a) => <article className={styles.card} key={a.id} aria-label={a.title}><h2><Link href={`/app/manage/events/${a.id}`}>{a.title}</Link></h2><p>{eventDate(a.starts_at)}</p><ActivityLocation location={a.location} /><p>{attendanceState(a)} · {a.visibility === "public" ? "一般公開" : "会員限定"}</p></article>)}</div>
      <nav className={styles.toolbar} aria-label="活動管理のページ">{page > 1 && <Link href={`/app/manage/events?page=${page - 1}`}>前のページ</Link>}{(count ?? 0) > page * 20 && <Link href={`/app/manage/events?page=${page + 1}`}>次のページ</Link>}</nav>
    </>;
  }}</WorkspacePage>;
}
