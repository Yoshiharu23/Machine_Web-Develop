import { AttendanceManagement } from "@/features/events/attendance-management";
import { ActivityHistory } from "@/features/events/history";
import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { currentMember } from "@/lib/auth/member";
import { managedDepartments } from "@/features/workspace/permissions";
import { ActivityForm, EventMessage } from "@/features/events/components";
import { eventDate, validActivityId } from "@/features/events/validation";
import styles from "@/features/events/events.module.css";
export const metadata: Metadata = { title: "活動の編集・出席者" };
export default async function EditActivity({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ message?: string; history?: string; member?: string; membersPage?: string; attendanceHistory?: string }> }) {
  const { id } = await params, { message, history, member, membersPage, attendanceHistory } = await searchParams;
  const historyPage = Math.max(1, Math.min(10000, Number.parseInt(history ?? "1", 10) || 1));
  return <WorkspacePage path="/app/manage" allow={(w) => managedDepartments(w).length > 0}>{async (workspace) => {
    const auth = await currentMember();
    if (!auth.ok || !validActivityId(id)) return <StatePanel title="活動を確認できません"><p>一覧から選び直してください。</p></StatePanel>;
    const { data: activity, error } = await auth.client.from("activities").select("*").eq("id", id).maybeSingle();
    if (error) return <StatePanel title="活動を読み込めません"><p>再読み込みしてください。</p></StatePanel>;
    if (!activity || (!workspace.roles.includes("operations_lead") && !managedDepartments(workspace).some((d) => d.id === activity.department_id))) return <StatePanel title="活動を確認できません"><p>担当範囲をご確認ください。</p></StatePanel>;
    const roster = await auth.client.rpc("activity_roster", { target: id });
    return <><h1>活動の編集・出席者</h1><EventMessage code={message} /><ActivityForm activity={activity} workspace={workspace} />
      <section className={styles.card}><h2>出席者{!roster.error && `（${roster.data?.length ?? 0}人）`}</h2>
        {roster.error ? <p role="status">出席者を取得できませんでした。再読み込みしてください。</p> : <>{!roster.data?.length && <p>まだ出席の記録はありません。</p>}<ul className={styles.roster}>{roster.data?.map((r) => <li key={r.member_id}><span>{r.display_name}</span><time dateTime={r.attended_at}>{eventDate(r.attended_at)}</time></li>)}</ul></>}
      </section><AttendanceManagement activity={activity} query={(member ?? "").slice(0,100)} page={Math.max(1, Math.min(10000, Number.parseInt(membersPage ?? "1",10) || 1))} historyPage={Math.max(1, Math.min(10000, Number.parseInt(attendanceHistory ?? "1",10) || 1))} /><ActivityHistory id={id} page={historyPage} /></>;
  }}</WorkspacePage>;
}
