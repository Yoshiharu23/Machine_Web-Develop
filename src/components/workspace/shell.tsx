import Link from "next/link";
import type { ReactNode } from "react";
import type { Workspace } from "@/lib/auth/workspace";
import { logout } from "@/app/auth/actions";
import { departments } from "@/features/departments/data";
import { canReadDepartment, managedDepartments } from "@/features/workspace/permissions";
import { SubmitButton } from "@/components/ui/submit-button";
import styles from "./workspace.module.css";

export function MemberShell({ workspace, path, children }: { workspace: Workspace; path: string; children: ReactNode }) {
  const navigation = [{ href: "/app", label: "会員ホーム" }, { href: "/app/books", label: "サークルの蔵書" }, { href: "/app/materials", label: "資料ライブラリ" }, { href: "/app/lecture-notes", label: "講義ノート作成" }, { href: "/app/events", label: "活動・出席" }, { href: "/app/members", label: "会員プロフィール" }, { href: "/app/me", label: "マイページ" }];
  if (managedDepartments(workspace).length) navigation.push({ href: "/app/manage", label: "運用管理" });
  return <div className={styles.shell}>
    <header className={styles.header}>
      <Link href="/app" prefetch={false} className={styles.brand}>Machine Economics<span>MEMBER WORKSPACE</span></Link>
      <div className={styles.account}><Link href="/app/me" prefetch={false} className={styles.name} aria-label={`ユーザーネームを変更：${workspace.displayName}`}>{workspace.displayName}</Link><form action={logout}><SubmitButton>ログアウト</SubmitButton></form></div>
    </header>
    <div className={styles.workspace}>
      <nav className={styles.sidebar} aria-label="会員画面のナビゲーション">
        <p className="eyebrow">WORKSPACE</p>
        <ul>{navigation.map(({ href, label }) => <li key={href}><Link prefetch={false} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link></li>)}</ul>
        <p className={`eyebrow ${styles.departmentLabel}`}>YOUR DEPARTMENTS</p>
        <ul>{departments.filter(({ id }) => canReadDepartment(workspace, id)).map(({ id, name }) => <li key={id}><Link prefetch={false} href={`/app/departments/${id}`} aria-current={path === `/app/departments/${id}` ? "page" : undefined}>{name}</Link></li>)}</ul>
        <div className={styles.help}><Link href="/contact">お問い合わせ</Link><Link href="/">公開ホーム</Link></div>
      </nav>
      <main id="main-content" tabIndex={-1} className={styles.main}>{children}</main>
    </div>
    <footer className={styles.footer}>Machine Economics <span>学びと活動をつなぐ、サークルの拠点。</span></footer>
  </div>;
}
