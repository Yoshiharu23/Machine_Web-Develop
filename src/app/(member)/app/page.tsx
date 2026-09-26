import type { Metadata } from "next";
import Link from "next/link";
import { DemoNotice } from "@/components/demo-notice";
import { demoMaterials, departments } from "@/features/demo/data";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "会員画面のデモ" };

export default function MemberDemoPage() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>Machine Economics</Link>
        <span className={styles.tag}>会員画面のデモ</span>
      </header>
      <div className={styles.workspace}>
        <nav className={styles.sidebar} aria-label="デモ画面のナビゲーション">
          <p className="eyebrow">WORKSPACE</p>
          <a href="#overview">概要</a>
          <a href="#materials">資料のサンプル</a>
          <a href="#departments">部門一覧</a>
          <Link href="/" className={styles.back}>ホームに戻る <span aria-hidden="true">↗</span></Link>
        </nav>
        <main id="main-content" tabIndex={-1} className={styles.main}>
          <DemoNotice />
          <section id="overview" className={styles.intro} aria-labelledby="dashboard-title">
            <p className="eyebrow">MEMBER HOME / DEMO</p>
            <h1 id="dashboard-title">学びのつづきは、ここから。</h1>
            <p>資料や部門の情報をひとつの場所に。会員向けの画面イメージをご覧いただけます。</p>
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
