import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentMember } from "@/lib/auth/member";
import { logout } from "@/app/auth/actions";
import Link from "next/link";
import { DemoNotice } from "@/components/demo-notice";
import { demoMaterials, departments } from "@/features/demo/data";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "会員ホーム" };

export default async function MemberPage() {
  const result = await currentMember();
  if (!result.ok) redirect(result.status === 401 ? "/login" : `/login?message=${result.status === 403 ? "denied" : "unavailable"}`);
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>Machine Economics</Link>
        <span className={styles.tag}>{result.member.display_name}</span>
        <form action={logout}><button className="button">ログアウト</button></form>
      </header>
      <div className={styles.workspace}>
        <nav className={styles.sidebar} aria-label="会員画面のナビゲーション">
          <p className="eyebrow">WORKSPACE</p>
          <a href="#overview">概要</a>
          <a href="#materials">資料のサンプル</a>
          <a href="#departments">部門一覧</a>
          <Link href="/" className={styles.back}>ホームに戻る <span aria-hidden="true">↗</span></Link>
        </nav>
        <main id="main-content" tabIndex={-1} className={styles.main}>
          <DemoNotice />
          <section id="overview" className={styles.intro} aria-labelledby="dashboard-title">
            <p className="eyebrow">MEMBER HOME</p>
            <h1 id="dashboard-title">学びのつづきは、ここから。</h1>
            <p>資料や部門の情報をひとつの場所に。資料ライブラリは現在準備中です。</p>
          </section>
          <section id="materials" aria-labelledby="materials-title">
            <div className={styles.sectionHeading}><h2 id="materials-title">資料ライブラリ</h2><span>表示サンプル / {demoMaterials.length}件</span></div>
            <div className={styles.materials}>
              {demoMaterials.map((material) => (
                <article key={material.id} className={styles.material}>
                  <span className={styles.format}>{material.format}</span>
                  <div><p className={styles.departmentName}>{material.department}</p><h3>{material.title}</h3><p className={styles.description}>{material.description}</p></div>
                  <span className={styles.sampleTag}>サンプル</span>
                </article>
              ))}
            </div>
            <p className={styles.note}>このデモにはファイルへのリンクや、資料を追加・変更する機能はありません。</p>
          </section>
          <section id="departments" className={styles.departments} aria-labelledby="departments-title">
            <div className={styles.sectionHeading}><h2 id="departments-title">部門一覧</h2><span>3つの学びの場</span></div>
            <div className={styles.departmentGrid}>
              {departments.map((department) => (
                <article key={department.id}><span>{department.number} / {department.english}</span><h3>{department.name}</h3><p>{department.description}</p></article>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
