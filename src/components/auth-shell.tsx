import Link from "next/link";
import type { ReactNode } from "react";
import { authMessages } from "@/lib/auth/validation";
import styles from "./auth-shell.module.css";

export function AuthShell({ title, message, children }: { title: string; message?: string; children: ReactNode }) {
  return <main id="main-content" tabIndex={-1} className={styles.shell}>
    <Link href="/" className={styles.brand}>Machine Economics</Link>
    <section className={styles.card}>
      <p className="eyebrow">MEMBER ACCESS</p><h1>{title}</h1>
      {message && authMessages[message] && <p role="status" className={styles.message}>{authMessages[message]}</p>}
      {children}
    </section>
    <Link href="/">ホームに戻る</Link>
  </main>;
}
