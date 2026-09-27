import type { Metadata } from "next";
import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import styles from "@/components/workspace/workspace.module.css";
export const metadata: Metadata = { title: "活動・イベント" };
export default function EventsPage() {
  return <WorkspacePage path="/app/events">{() => <>
    <header className={styles.intro}><p className="eyebrow">ACTIVITIES</p><h1>活動・イベント</h1><p>これからの活動や、参加方法を確認する場所。</p></header>
    <StatePanel title="活動予定の掲載を準備しています">
      <p>日程や参加・出席の案内は、準備が整い次第掲載します。</p>
      <Link href="/app" prefetch={false}>会員ホームに戻る</Link>
    </StatePanel>
  </>}</WorkspacePage>;
}
