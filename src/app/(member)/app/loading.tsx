import Link from "next/link";
import styles from "@/components/ui/ui.module.css";
export default function Loading() {
  return <main id="main-content" tabIndex={-1} className={styles.standalone} aria-busy="true">
    <p className={styles.brand}>Machine Economics</p>
    <h1>会員ページを読み込んでいます</h1><p role="status">読み込み中です。しばらくお待ちください。</p>
    <div aria-hidden="true"><div className={styles.skeleton} /><div className={styles.skeleton} /></div>
    <div className={styles.actions}><Link href="/">公開ホームに戻る</Link></div>
  </main>;
}
