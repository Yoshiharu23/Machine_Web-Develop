import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { PublicMotion } from "./public/public-motion";
import { PublicNav } from "./public/public-nav";
import styles from "./public-shell.module.css";
export function PublicShell({ children }: { children: ReactNode }) {
  return <PublicMotion className={styles.site}>
    <header className={styles.header}>
      <Link href="/" className={styles.brand} aria-label="Machine Economics ホーム"><Image src="/brand/machine-economics.jpg" width={72} height={72} alt="" className={styles.logo} unoptimized /><span>マシンエコノミクス<small>立命館大学 経済学AI研究会</small></span></Link>
      <PublicNav />
    </header>
    {children}
    <footer className={styles.footer}>
      <div><p className={styles.footerBrand}>Machine Economics<span>.</span></p><p>立命館大学 経済学AI研究会 マシンエコノミクス</p></div>
      <div className={styles.footerLinks}><Link href="/circle">私たちが大切にしていること</Link><Link href="/activities">これまでの活動</Link><Link href="/">ホームに戻る</Link></div>
      <div className={styles.footerBottom}><span>経済学 × 情報技術 × プログラミング</span><span>立命館大学 経済学AI研究会</span></div>
    </footer>
  </PublicMotion>;
}
