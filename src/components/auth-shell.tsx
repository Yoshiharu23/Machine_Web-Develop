import Link from "next/link";
import type { ReactNode } from "react";
import { authMessages } from "@/lib/auth/validation";
import styles from "./auth-shell.module.css";
import { AuthFeedback } from "./auth-feedback";

export function AuthShell({ title, message, children }: { title: string; message?: string; children: ReactNode }) {
  return <main id="main-content" tabIndex={-1} className={styles.shell}>
    <Link href="/" className={styles.brand}>Machine Economics</Link>
    <section className={styles.card}>
      <p className="eyebrow">MEMBER ACCESS</p><h1>{title}</h1>
      {message && authMessages[message] && <AuthFeedback message={authMessages[message]} />}
      {children}
      <p className={styles.contact}><Link href="/contact">お問い合わせ</Link> <span>窓口準備中</span></p>
    </section>
    <Link href="/">ホームに戻る</Link>
  </main>;
}
