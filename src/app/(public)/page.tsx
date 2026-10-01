import type { Metadata } from "next";
import Link from "next/link";
import { activities, circleFacts, communityActivities, faqs, publicDepartments, universityArticles, values } from "@/features/public/content";
import { FieldGraphic, ResearchDiagram } from "@/components/public/research-diagram";
import { JoinBanner } from "@/components/public/join-banner";
import { SocialLink } from "@/components/public/social-link";
import styles from "@/components/public/site.module.css";

export const metadata: Metadata = {
  title: { absolute: "マシンエコノミクス | 立命館大学 経済学AI研究会 · Machine Economics" },
  description: "経済学、AI・データ、実用的なプログラミング。45人の仲間と学び、大学・地域とつながる立命館大学の学術サークル、マシンエコノミクス。理念・3部門・活動を紹介します。",
};
export default function HomePage() {
  return <main id="main-content" tabIndex={-1}>
    <section className={styles.hero} aria-labelledby="hero-title">
      <div>
        <p className={styles.eyebrow}><span className={styles.smallDot} /> RITSUMEIKAN UNIVERSITY</p>
        <p className={styles.heroKicker}>経済学AI研究会 マシンエコノミクス</p>
        <h1 id="hero-title">知をつなぎ、<br />可能性を<span className={styles.underlined}>ひらく。</span></h1>
        <p className={styles.lead}>経済学とテクノロジーの交わる場所で。<br />自ら学び、仲間と深め、社会につながる問いに挑む。</p>
        <Link href="/circle" className={styles.primaryLink}>私たちについて <span aria-hidden="true">↗</span></Link>
        <div className={styles.heroNote}><span aria-hidden="true">↓</span> 好奇心の先にある、新しいつながり。</div>
      </div>
      <figure className={styles.heroVisual}><div className={styles.visualTop}><span>THREE FIELDS. ONE CURIOSITY.</span><span>01 — 03</span></div><ResearchDiagram /><figcaption>ひとつの興味から、分野を越えた学びへ。</figcaption></figure>
    </section>
    <div className={styles.disciplineBar}><span>ECONOMICS</span><span aria-hidden="true">×</span><span>AI & DATA</span><span aria-hidden="true">×</span><span>PROGRAMMING</span></div>
    <section className={styles.facts} aria-label="サークルの現在"><div><span className={styles.factLabel}>ともに探究する仲間</span><strong>{circleFacts.members}<small>人</small></strong><span className={styles.factDate}>{circleFacts.confirmedAt}</span></div><div><span className={styles.factLabel}>興味を深める</span><strong>3<small>部門</small></strong><span className={styles.factDate}>ファイナンス / AI・データ / アプリ開発</span></div><div className={styles.factCommunity}><span className={styles.factLabel}>学びのフィールド</span><strong>大学から、地域へ。</strong><span className={styles.factDate}>立命の家・草津市キャンパスツアーなどに参加</span></div></section>
    <section className={styles.section} aria-labelledby="about-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>01 / ABOUT US</p><div><h2 id="about-title">夢中になれる問いと、<br />一緒に考える仲間。</h2><p>自分の「知りたい」を持ち寄る、開かれた学びのコミュニティ。<br />主体性と知的好奇心を大切に、学問と実践をつなぎます。</p></div></div>
      <div className={styles.values}>{values.map((value) => <article key={value.number}><span className={styles.number}>{value.number}</span><h3>{value.title}</h3><p>{value.text}</p></article>)}</div>
    </section>
    <section id="departments" className={`${styles.section} ${styles.departmentsSection}`} aria-labelledby="departments-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>02 / OUR DEPARTMENTS</p><div><h2 id="departments-title">興味から選ぶ、3つの入口。</h2><p>ファイナンス、AI・データ、アプリ開発。<br />それぞれの専門性を育てながら、分野の境界を越えていく。</p></div></div>
      <div className={styles.departmentGrid}>{publicDepartments.map((department) => <article key={department.id} className={styles.department} data-field={department.id}>
        <div className={styles.departmentArt}><div><span>FIELD / {department.number}</span><span aria-hidden="true">↗</span></div><FieldGraphic field={department.id} /></div>
        <div className={styles.departmentBody}><p className={styles.eyebrow}>{department.english}</p><h3>{department.name}</h3><p className={styles.departmentLead}>{department.lead}</p><p>{department.description}</p><Link href={`/departments/${department.id}`} className={styles.textLink}>{department.name}を知る <span aria-hidden="true">↗</span></Link></div>
      </article>)}</div>
    </section>
    <section className={styles.community} aria-labelledby="community-title"><div className={styles.communityIntro}><p className={styles.eyebrow}>03 / UNIVERSITY & COMMUNITY</p><h2 id="community-title">学びの輪を、<br />地域にも。</h2><p>立命館大学とのつながりを深め、<br />大学と地域をつなぐ活動にも取り組んでいます。</p><Link href="/activities#community" className={styles.textLink}>大学・地域との活動を知る <span aria-hidden="true">↗</span></Link></div><div className={styles.communityList}>{communityActivities.map((activity,index) => <article key={activity.id}><span className={styles.number}>0{index+1}</span><h3>{activity.title}</h3><p>{activity.text}</p></article>)}</div></section>
    <section className={styles.section} aria-labelledby="activities-title">
      <div className={styles.sectionHeading}><p className={styles.eyebrow}>04 / OUR EXPLORATIONS</p><div><h2 id="activities-title">学びは、挑戦へつながる。</h2><p>コンテスト、講演会、自主ゼミ。これまでの活動の一部をご紹介します。</p></div></div>
      <article className={styles.achievement}><div className={styles.awardNumber} aria-hidden="true">01<span>JAPAN CHAMPION</span></div><div><p className={styles.eyebrow}>CFA INSTITUTE RESEARCH CHALLENGE</p><h3>{universityArticles[0].title}</h3><p>{universityArticles[0].description}</p><p className={styles.articleDate}>大学記事掲載日 <time dateTime="2024-01-11">2024.01.11</time></p><Link href="/activities#cfa" className={styles.textLink}>実績と大学の紹介記事を見る <span aria-hidden="true">↗</span></Link></div></article>
      <div>{[...activities.slice(0,2), universityArticles[1]].map((activity,index) => <Link key={activity.id} href={`/activities#${activity.id}`} className={styles.activityRow}><span className={styles.number}>0{index+1}</span><span className={styles.activityCategory}>{activity.category}</span><h3>{activity.title}</h3><span className={styles.pastLabel}>過去の活動</span><span aria-hidden="true">↗</span></Link>)}</div>
      <div className={styles.alignRight}><Link href="/activities" className={styles.textLink}>これまでの活動を見る <span aria-hidden="true">→</span></Link></div>
    </section>
    <section className={styles.vision} aria-labelledby="vision-title"><div><p className={styles.lightEyebrow}>OUR VISION</p><h2 id="vision-title">探究を、<br />社会へひらいていく。</h2></div><div><p>データ分析や研究発表、アプリ制作。<br />学びを実践に変え、やがて社会や学問の場で<br />活躍できる力を育てることを目指しています。</p><Link href="/circle#vision" className={styles.lightLink}>私たちが目指す未来 <span aria-hidden="true">↗</span></Link></div><span className={styles.visionWord} aria-hidden="true">BEYOND.</span></section>
    <section className={styles.section} aria-labelledby="faq-title"><div className={styles.sectionHeading}><p className={styles.eyebrow}>05 / QUESTIONS</p><h2 id="faq-title">もう少し、知りたい。</h2></div><div className={styles.faqs}>{faqs.map((faq) => <details key={faq.question}><summary><span>{faq.question}</span><span className={styles.faqIcon} aria-hidden="true" /></summary><p>{faq.answer}</p></details>)}</div></section>
    <SocialLink /><JoinBanner />
  </main>;
}
