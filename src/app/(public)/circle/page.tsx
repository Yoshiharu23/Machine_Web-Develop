import type { Metadata } from "next";
import Link from "next/link";
import { circleFacts, values } from "@/features/public/content";
import { JoinBanner } from "@/components/public/join-banner";
import { ResearchDiagram } from "@/components/public/research-diagram";
import styles from "@/components/public/site.module.css";

export const metadata: Metadata = { title: "私たちについて", description: "立命館大学の学術サークル、マシンエコノミクス。経済学・プログラミング・AIの交わる領域を、自ら学び、仲間と探究します。" };
export default function CirclePage() {
  return <main id="main-content" tabIndex={-1}>
    <header data-reveal className={styles.pageHeader}><nav aria-label="パンくず" className={styles.breadcrumb}><Link href="/">ホーム</Link><span>/</span><span>私たちについて</span></nav><p className={styles.eyebrow}>マシンエコノミクスについて</p><h1>夢中になれる問いを、<br />一緒に深めよう。</h1><p className={styles.intro}>経済学AI研究会 マシンエコノミクスは、立命館大学の学術サークルです。創設{circleFacts.year}年目の、若く勢いのあるサークルです。経済学と情報技術をつなぎ、主体的な学びと実践に取り組みます。</p></header>
    <section className={`${styles.section} ${styles.split}`} aria-labelledby="learning-title"><div className={styles.prose}><p className={styles.eyebrow}>学んでいること</p><h2 id="learning-title">分野の交差点に、<br />新しい発見がある。</h2><p>経済学、実用的なプログラミング、AI・機械学習などの先進的な情報技術。それぞれを学びながら、分野のあいだにある問いを探究します。</p><p>金融や統計、データ分析、深層学習・コンピュータビジョン、Web・アプリ制作。興味を持ったテーマを自分で調べ、手を動かし、仲間と議論することを大切にしています。</p><Link href="/#departments" className={styles.textLink}>3つの部門を知る <span aria-hidden="true">→</span></Link></div><figure className={styles.heroVisual}><ResearchDiagram /><figcaption>経済学 × AI・データ × プログラミング</figcaption></figure></section>
    <section className={`${styles.section} ${styles.departmentsSection}`} aria-labelledby="values-title"><div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>大切にしていること</p><h2 id="values-title">大切にしていること。</h2></div><div className={styles.values}>{values.map(value => <article key={value.number}><span className={styles.number}>{value.number}</span><h3>{value.title}</h3><p>{value.text}</p></article>)}</div></section>
    <section className={`${styles.section} ${styles.split}`} aria-labelledby="members-title"><div><p className={styles.eyebrow}>集まる仲間</p><h2 id="members-title">{circleFacts.members}人の関心が、<br />学びを広げていく。</h2><p className={styles.note}>{circleFacts.confirmedAt}</p></div><div className={styles.prose}><p>学部や学年の枠を越えて、知的好奇心でつながるコミュニティ。自分のペースで学びながら、知識や気づきを持ち寄ります。</p><p>学内での探究に加え、立命の家や草津市キャンパスツアーなど、大学・地域との交流にも取り組んでいます。</p><Link href="/activities#community" className={styles.textLink}>地域とのつながりを見る <span aria-hidden="true">→</span></Link></div></section>
    <section id="vision" className={styles.vision} aria-labelledby="vision-title"><div><p className={styles.lightEyebrow}>これからの目標</p><h2 id="vision-title">学びを、社会と学問の<br />次の可能性へ。</h2></div><div><p>分析コンペや研究発表、アプリ制作などへの挑戦を通じて、専門知識と実践する力を育てていく。</p><p>地域や企業との協働、研究成果の発信など、学びの先にある可能性を広げることを目指しています。</p><p>これらはビジョンとして掲げている目標です。</p></div></section><JoinBanner />
  </main>;
}
