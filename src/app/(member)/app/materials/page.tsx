import type { Metadata } from "next";
import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import styles from "@/components/workspace/workspace.module.css";
export const metadata: Metadata = { title: "資料ライブラリ" };
export default function MaterialsPage() {
  return <WorkspacePage path="/app/materials">{() => <>
    <header className={styles.intro}><p className="eyebrow">LIBRARY</p><h1>資料ライブラリ</h1><p>会員共通の資料と、所属・担当部門の学びを見つける場所。</p></header>
    <StatePanel title="資料ライブラリを準備しています">
      <p>資料の一覧・検索・閲覧は、準備が整い次第利用できるようになります。</p>
      <Link href="/app" prefetch={false}>会員ホームに戻る</Link>
    </StatePanel>
  </>}</WorkspacePage>;
}
