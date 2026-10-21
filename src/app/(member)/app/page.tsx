import { NextActivities } from "@/features/events/next-activities";
import type { Metadata } from "next";
import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { departments } from "@/features/departments/data";
import { canReadDepartment, managedDepartments } from "@/features/workspace/permissions";
import { StatePanel } from "@/components/ui/state-panel";
import styles from "@/components/workspace/workspace.module.css";

export const metadata: Metadata = { title: "会員ホーム" };

export default function MemberPage() {
  return <WorkspacePage path="/app">{(workspace) => <>
    <header className={styles.intro}><p className="eyebrow">MEMBER HOME</p><h1>学びのつづきは、ここから。</h1><p>あなたの部門や活動の情報を、ひとつの場所に。</p></header>
    <div className={styles.quickLinks}>
      <Link className="button" href="/app/books" prefetch={false}>サークルの蔵書へ</Link>
      <Link className="button" href="/app/materials" prefetch={false}>資料ライブラリへ</Link>
      <Link className="button" href="/app/events" prefetch={false}>活動・出席へ</Link>
      {managedDepartments(workspace).length > 0 && <Link className="button" href="/app/manage" prefetch={false}>運用管理へ</Link>}
    </div>
    <NextActivities />
    <section className={styles.section} aria-labelledby="departments-title">
      <h2 id="departments-title">3つの部門</h2>
      <div className={styles.grid}>{departments.map((department) => {
        const allowed = canReadDepartment(workspace, department.id);
        return <article key={department.id} className={styles.card}>
          <span className="eyebrow">{department.number} / {department.english}</span><h3>{department.name}</h3><p>{department.description}</p>
          {allowed ? <><span className={styles.badge}>{workspace.memberships.includes(department.id) ? "所属部門" : "担当部門"}</span><br /><Link href={`/app/departments/${department.id}`} prefetch={false}>{department.name}のページへ →</Link></> : <span className={styles.unavailable}>所属・担当の会員が利用できます</span>}
        </article>;
      })}</div>
    </section>
    <section className={styles.section} aria-label="ご利用案内">
      <StatePanel title={departments.some(({ id }) => canReadDepartment(workspace, id)) ? "会員向けの情報を準備しています" : "所属部門はまだ設定されていません"}>
        <p>{departments.some(({ id }) => canReadDepartment(workspace, id)) ? "資料や活動予定は、準備が整い次第こちらから確認できるようになります。" : "部門のページを利用するには所属または担当の設定が必要です。運用責任者へご相談ください。"}</p>
        <Link href="/contact">お問い合わせについて</Link>
      </StatePanel>
    </section>
  </>}</WorkspacePage>;
}
