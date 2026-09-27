import Link from "next/link";
import { StatePanel } from "@/components/ui/state-panel";
import { RetryButton } from "@/components/ui/retry-button";
import styles from "@/components/ui/ui.module.css";

export function WorkspaceUnavailable({ retry }: { retry?: () => void }) {
  return <main id="main-content" tabIndex={-1} className={styles.standalone}>
    <Link href="/" className={styles.brand}>Machine Economics</Link>
    <StatePanel title="会員ページを読み込めませんでした。" heading="h1" label="PLEASE TRY AGAIN">
      <p role="alert">接続が不安定か、一時的にサービスを利用できません。時間をおいて再試行してください。</p>
      <div className={styles.actions}><RetryButton retry={retry} /><Link href="/">公開ホームに戻る</Link><Link href="/contact">お問い合わせ</Link></div>
    </StatePanel>
  </main>;
}
