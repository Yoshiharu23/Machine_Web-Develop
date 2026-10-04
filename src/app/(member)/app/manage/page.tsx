import type { Metadata } from "next";
import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { managedDepartments } from "@/features/workspace/permissions";
import styles from "@/components/workspace/workspace.module.css";
export const metadata: Metadata = { title: "運用管理" };
export default function ManagePage() {
  return <WorkspacePage path="/app/manage" allow={(workspace) => managedDepartments(workspace).length > 0}>{(workspace) => <>
    <header className={styles.intro}><p className="eyebrow">OPERATIONS</p><h1>運用管理</h1><p>あなたの役割と、担当する範囲を確認できます。</p></header>
    <section className={styles.card} aria-labelledby="scope-title"><h2 id="scope-title">あなたの運用権限</h2>
      <p>役割：{workspace.roles.includes("operations_lead") ? "運用責任者" : "運用担当"}</p>
      <ul className={styles.scopeList}>{managedDepartments(workspace).map(({ id, name }) => <li key={id} className={styles.badge}>{name}</li>)}</ul>
      <p>運用できる範囲と資料を閲覧できる範囲は異なります。機密資料の閲覧には個別の許可が必要です。</p>
    </section>
    <section className={styles.section}><StatePanel title="活動・出席の管理"><p>活動の日時・案内・中止を設定し、担当する活動の出席者を確認できます。</p><Link className="button" href="/app/manage/events" prefetch={false}>活動管理へ</Link></StatePanel></section>
    <section className={styles.section}><StatePanel title="資料の登録・更新">
      <p>担当範囲と閲覧許可のある資料を管理できます。Drive接続は確認待ちです。</p>
      <Link className="button" href="/app/manage/materials" prefetch={false}>資料管理へ</Link>
      {workspace.roles.includes("operations_lead") && <p>会員の招待・所属変更・利用停止の画面も準備中です。運用役割の変更は開発者へ依頼してください。</p>}
    </StatePanel></section>
  </>}</WorkspacePage>;
}
