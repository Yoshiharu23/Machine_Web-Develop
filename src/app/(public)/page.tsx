import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { activities, circleFacts, communityActivities, faqs, publicDepartments, universityArticles, values } from "@/features/public/content";
import { FieldGraphic } from "@/components/public/research-diagram";
import { PeopleVisual } from "@/components/public/people-visual";
import { CurrentActivities } from "@/components/public/current-activities";
import { JoinBanner } from "@/components/public/join-banner";
import { SocialLink } from "@/components/public/social-link";
import styles from "@/components/public/site.module.css";

export const metadata: Metadata = {
  title: { absolute: "マシンエコノミクス | 立命館大学 経済学AI研究会 · Machine Economics" },
  description: "経済学、AI・データ、実用的なプログラミング。45人の仲間と学び、大学・地域とつながる立命館大学の学術サークル、マシンエコノミクス。理念・3部門・活動を紹介します。",
};
export default function HomePage() {
  return <main id="main-content" tabIndex={-1} className={styles.homePage}>
    <section className={styles.posterHero} aria-labelledby="hero-title">

      <div className={styles.posterStage}>
        <div className={styles.posterCopy}>
          <p className={styles.eyebrow}>創設{circleFacts.year}年目の学術サークル</p>
          <h1 id="hero-title"><span>経済を読む。</span><span>モデルを理解する。</span><span>自分でつくる。</span></h1>
        </div>
        <PeopleVisual />

      </div>
      <div className={styles.heroWordmark} aria-hidden="true">Machine Economics</div>
      <div className={styles.posterBottom}>
        <p className={styles.lead}>マシンエコノミクスは、経済学・AI(機械学習)・プログラミングを学ぶ45人が集まる、若く勢いのあるサークルです。研究も制作も地域との活動も、自分たちで広げています。</p>
        <div><p className={styles.posterCaption}>経済学も、コードも。興味のあるところから。</p><Link href="/circle" className={styles.primaryLink}>私たちについて <span aria-hidden="true">↗</span></Link></div>
      </div>
    </section>
    <section data-reveal className={styles.facts} aria-label="サークルの現在"><div><span className={styles.factLabel}>サークルの仲間</span><strong>{circleFacts.members}<small>人</small></strong><span className={styles.factDate}>{circleFacts.confirmedAt}</span></div><div><span className={styles.factLabel}>興味を深める</span><strong>3<small>部門</small></strong><span className={styles.factDate}>ファイナンス / AI・データ / アプリ開発</span></div><div className={styles.factCommunity}><span className={styles.factLabel}>学びのフィールド</span><strong>大学から、地域へ。</strong><span className={styles.factDate}>立命の家・草津市キャンパスツアーなどに参加</span></div></section>
    <CurrentActivities />
    <section className={`${styles.section} ${styles.aboutEditorial}`} aria-labelledby="about-title">
      <div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>私たちの学び方</p><div><h2 id="about-title">みんなで学ぶ。<br />話してみる。</h2><p>自分の「知りたい」「やりたい」を持ち寄る、開かれた学びのコミュニティ。<br />主体性と知的好奇心を大切に、学問と実践をつなぎます。</p></div></div>
      <div data-reveal className={styles.photoSpread}><Image src="/photos/study-session.webp" width={1477} height={1108} sizes="(max-width: 760px) 88vw, 55vw" alt="机を囲んで資料を読み、意見を交わすサークルの仲間" /><Image src="/photos/programming-session.webp" width={1600} height={1200} sizes="(max-width: 760px) 65vw, 32vw" alt="パソコンを持ち寄って学ぶサークルの活動風景" /></div>
      <div className={styles.values}>{values.map((value) => <article data-reveal key={value.number}><span className={styles.number}>{value.number}</span><h3>{value.title}</h3><p>{value.text}</p></article>)}</div>
    </section>
    <section id="departments" className={`${styles.section} ${styles.departmentsSection}`} aria-labelledby="departments-title">
      <div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>研究と制作</p><div><h2 id="departments-title">何を勉強しよう。<br />何をつくろう。</h2><p>ファイナンス、AI・データ、アプリ開発。<br />それぞれの専門性を育てながら、分野の境界を越えていく。</p></div></div>
      <div className={styles.departmentGrid}>{publicDepartments.map((department) => <article data-reveal key={department.id} className={styles.department} data-field={department.id}>
        <div className={styles.departmentArt}><div><span>{department.number}</span><span aria-hidden="true">↗</span></div><FieldGraphic field={department.id} /></div>
        <div className={styles.departmentBody}><h3>{department.name}</h3><p className={styles.departmentLead}>{department.lead}</p><p>{department.description}</p><Link href={`/departments/${department.id}`} className={styles.textLink}>{department.name}を知る <span aria-hidden="true">↗</span></Link></div>
      </article>)}</div>
    </section>
    <section className={styles.community} aria-labelledby="community-title"><div data-reveal className={styles.communityIntro}><Image className={styles.communityPhoto} src="/photos/community.webp" width={1477} height={1108} sizes="(max-width: 760px) 88vw, 40vw" alt="2026年度の立命の家で参加者が集まった様子" /><p className={styles.eyebrow}>大学・地域とのつながり</p><h2 id="community-title">学んだことを、<br />地域の体験に。</h2><p>立命館大学とのつながりを深め、<br />大学と地域をつなぐ活動にも取り組んでいます。</p><Link href="/activities#community" className={styles.textLink}>大学・地域との活動を知る <span aria-hidden="true">↗</span></Link></div><div className={styles.communityList}>{communityActivities.map((activity,index) => <article key={activity.id}><span className={styles.number}>0{index+1}</span><h3>{activity.title}</h3><p>{activity.text}</p></article>)}</div></section>
    <section className={styles.section} aria-labelledby="activities-title">
      <div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>活動の記録</p><div><h2 id="activities-title">コンペも、講演会も。</h2><p>コンテスト、講演会、自主ゼミ。これまでの活動の一部をご紹介します。</p></div></div>
      <article data-reveal className={styles.achievement}><div className={styles.awardNumber} aria-hidden="true">日本大会<br /><strong>優勝</strong></div><div><p className={styles.eyebrow}>企業分析への挑戦</p><h3>{universityArticles[0].title}</h3><p>{universityArticles[0].description}</p><p className={styles.articleDate}>大学記事掲載日 <time dateTime="2024-01-11">2024.01.11</time></p><Link href="/activities#cfa" className={styles.textLink}>実績と大学の紹介記事を見る <span aria-hidden="true">↗</span></Link></div></article>
      <div>{[...activities.slice(0,2), universityArticles[1]].map((activity,index) => <Link key={activity.id} href={`/activities#${activity.id}`} className={styles.activityRow}><span className={styles.number}>0{index+1}</span><span className={styles.activityCategory}>{activity.category}</span><h3>{activity.title}</h3><span className={styles.pastLabel}>過去の活動</span><span aria-hidden="true">↗</span></Link>)}</div>
      <div className={styles.alignRight}><Link href="/activities" className={styles.textLink}>これまでの活動を見る <span aria-hidden="true">→</span></Link></div>
    </section>
    <section data-reveal className={styles.vision} aria-labelledby="vision-title"><div><p className={styles.lightEyebrow}>これから取り組みたいこと</p><h2 id="vision-title">次は、何に<br />挑戦しよう。</h2></div><div><p>データ分析や研究発表、アプリ制作。<br />学びを実践に変え、やがて社会や学問の場で<br />活躍できる力を育てることを目指しています。</p><Link href="/circle#vision" className={styles.lightLink}>私たちが目指す未来 <span aria-hidden="true">↗</span></Link></div></section>
    <section className={styles.section} aria-labelledby="faq-title"><div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>よくある質問</p><h2 id="faq-title">参加の前に、気になること。</h2></div><div className={styles.faqs}>{faqs.map((faq) => <details key={faq.question}><summary><span>{faq.question}</span><span className={styles.faqIcon} aria-hidden="true" /></summary><p>{faq.answer}</p></details>)}</div></section>
    <SocialLink /><JoinBanner />
  </main>;
}
