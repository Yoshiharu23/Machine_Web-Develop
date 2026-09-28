import Link from "next/link";
import { StatePanel } from "@/components/ui/state-panel";
import styles from "@/components/ui/ui.module.css";
export default function MemberNotFound() {
  return <main id="main-content" tabIndex={-1} className={styles.standalone}>
    <StatePanel title="ページが見つかりませんでした。" heading="h1" label="404 / PAGE NOT FOUND">
      <p>URLをご確認いただくか、会員ホームから移動してください。</p>
      <Link className="button" href="/app" prefetch={false}>会員ホームに戻る</Link>
    </StatePanel>
  </main>;
}
