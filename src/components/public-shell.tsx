import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./public-shell.module.css";
export function PublicShell({ children }: { children: ReactNode }) {
  return <>
    <header className={`container ${styles.header}`}>
      <Link href="/" className={styles.brand} aria-label="Machine Economics ホーム"><span className={styles.mark} aria-hidden="true">Me</span><span>Machine Economics<small>マシンエコノミクス</small></span></Link>
      <nav aria-label="メインナビゲーション"><Link href="/#departments">3つの部門</Link><Link href="/contact">お問い合わせ</Link></nav>
    </header>
    {children}
    <footer className={`container ${styles.footer}`}><span>Machine Economics</span><Link href="/">ホームに戻る</Link><span>学びと活動をつなぐ、サークルの拠点。</span></footer>
  </>;
}
