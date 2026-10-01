"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/components/public-shell.module.css";
export function PublicNav() {
  const pathname = usePathname();
  return <nav className={styles.navigation} aria-label="メインナビゲーション"><Link href="/circle" aria-current={pathname === "/circle" ? "page" : undefined}>サークルについて</Link><Link href="/#departments">3つの部門</Link><Link href="/activities" aria-current={pathname === "/activities" ? "page" : undefined}>活動紹介</Link><Link href="/contact" aria-current={pathname === "/contact" ? "page" : undefined}>お問い合わせ</Link><Link href="/login" className={styles.login}>会員ログイン <span aria-hidden="true">↗</span></Link></nav>;
}
