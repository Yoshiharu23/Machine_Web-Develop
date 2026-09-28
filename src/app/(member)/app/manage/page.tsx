import type { Metadata } from "next";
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
    <section className={styles.section}><StatePanel title="更新・管理機能を準備しています">
      <p>資料や活動予定の更新機能は、準備が整い次第ここに追加します。</p>
      {workspace.roles.includes("operations_lead") && <p>会員の招待・所属変更・利用停止の画面も準備中です。運用役割の変更は開発者へ依頼してください。</p>}
    </StatePanel></section>
  </>}</WorkspacePage>;
}
