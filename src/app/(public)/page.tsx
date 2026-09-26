import Link from "next/link";
import { DemoNotice } from "@/components/demo-notice";
import { departments } from "@/features/demo/data";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <>
      <header className={`container ${styles.header}`}>
        <Link href="/" className={styles.brand} aria-label="Machine Economics ホーム">
          <span className={styles.mark} aria-hidden="true">M<span>e</span></span>
          <span>Machine Economics<small>マシンエコノミクス</small></span>
        </Link>
        <nav aria-label="メインナビゲーション"><a href="#departments">3つの部門 <span aria-hidden="true">↗</span></a></nav>
      </header>
      <main id="main-content" tabIndex={-1} className="container">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <p className="eyebrow">LEARN. BUILD. CONNECT.</p>
            <h1 id="hero-title">学びを、つなぐ。<br />アイデアを、かたちに。</h1>
            <p className={styles.lead}>ファイナンス、AI・データ、アプリ開発。<br />それぞれの好奇心が交わる、私たちの活動拠点。</p>
            <Link className="button" href="/app">会員画面のデモを見る <span aria-hidden="true">→</span></Link>
          </div>
          <div className={styles.visual} aria-hidden="true">
            <div className={styles.orbit} />
            <span className={styles.visualLabel}>OUR LEARNING NETWORK</span>
            <div className={styles.center}>M<span>e</span><small>CONNECT THE DOTS</small></div>
            <span className={`${styles.node} ${styles.nodeFinance}`}>01 / FINANCE</span>
            <span className={`${styles.node} ${styles.nodeAi}`}>02 / AI & DATA</span>
            <span className={`${styles.node} ${styles.nodeApp}`}>03 / DEVELOPMENT</span>
            <span className={styles.visualFoot}>異なる視点から、ひとつ先へ。</span>
          </div>
        </section>
        <DemoNotice />
        <section id="departments" className={styles.departments} aria-labelledby="departments-title">
          <div className={styles.sectionHeading}><div><p className="eyebrow">OUR DEPARTMENTS</p><h2 id="departments-title">3つの分野から、広がる学び。</h2></div><span>興味を起点に、ともに学ぶ。</span></div>
          <div className={styles.grid}>
            {departments.map((department) => (
              <article key={department.id} className={styles.department}>
                <span className={styles.number}>{department.number}</span>
                <p className={styles.english}>{department.english}</p>
                <h3>{department.name}</h3><p>{department.description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className={`container ${styles.footer}`}><span>Machine Economics</span><span>学びと活動をつなぐ、サークルの拠点。</span></footer>
    </>
  );
}
