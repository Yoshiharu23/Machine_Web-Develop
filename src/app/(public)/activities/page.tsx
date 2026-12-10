import type { Metadata } from "next";
import Link from "next/link";
import { activities, communityActivities, universityArticles } from "@/features/public/content";
import { CurrentActivities } from "@/components/public/current-activities";
import { JoinBanner } from "@/components/public/join-banner";
import { SocialLink } from "@/components/public/social-link";
import styles from "@/components/public/site.module.css";

export const metadata: Metadata = { title: "活動と実績", description: "CFA協会リサーチ・チャレンジ日本大会優勝、データサイエンティスト講演会、立命の家など。マシンエコノミクスの学びと地域での活動を紹介します。" };
export default function ActivitiesPage() {
  return <main id="main-content" tabIndex={-1}>
    <header data-reveal className={styles.pageHeader}><nav aria-label="パンくず" className={styles.breadcrumb}><Link href="/">ホーム</Link><span>/</span><span>活動と実績</span></nav><p className={styles.eyebrow}>活動と実績</p><h1>学んで、試して、<br />世界とつながる。</h1><p className={styles.intro}>コンテストへの挑戦から、大学・地域との交流まで。好奇心を出発点に広がる、私たちの活動をご紹介します。</p><nav aria-label="活動の目次" className={styles.sectionNav}><Link href="/schedule">公開の活動予定</Link><a href="#current-activities">現在の活動</a><a href="#university">大学公式記事</a><a href="#community">地域との交流</a><a href="#past">これまでの活動</a></nav></header>
    <CurrentActivities />
    <section id="university" className={styles.section} aria-labelledby="articles-title"><div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>大学公式の記事から</p><div><h2 id="articles-title">大学に紹介された活動。</h2><p>それぞれの記事掲載当時の実績です。</p></div></div>{universityArticles.map(article => <article id={article.id} key={article.id} className={styles.activityDetail}><div><p className={styles.eyebrow}>{article.category}</p><p className={styles.articleDate}>大学記事掲載日<br /><time dateTime={article.date}>{article.dateLabel}</time></p></div><div><h3>{article.title}</h3><p>{article.description}</p><a href={article.href} className={styles.textLink} target="_blank" rel="noopener noreferrer">立命館大学の紹介記事を読む <span aria-hidden="true">↗</span><span className={styles.srText}>（新しいタブで開きます）</span></a></div></article>)}</section>
    <section id="community" className={styles.community} aria-labelledby="community-title"><div className={styles.communityIntro}><p className={styles.eyebrow}>大学と地域</p><h2 id="community-title">大学と地域を、<br />もっと身近に。</h2><p>立命館大学とのつながりを深めながら、地域との交流・貢献にも取り組んでいます。</p><p className={styles.note}>2026年10月現在の活動紹介</p></div><div className={styles.communityList}>{communityActivities.map((activity,index) => <article key={activity.id} id={activity.id}><span className={styles.number}>0{index+1}</span><h3>{activity.title}</h3><p>{activity.text}</p><p>{activity.detail}</p><p className={styles.articleDate}>{activity.dateType}：<time dateTime={activity.date}>{activity.dateLabel}</time></p><a href={activity.href} className={styles.textLink} target="_blank" rel="noopener noreferrer">{activity.sourceLabel} <span aria-hidden="true">↗</span><span className={styles.srText}>（新しいタブで開きます）</span></a><p className={styles.note}>{activity.sourceNote}</p></article>)}</div></section>
    <section id="past" className={styles.section} aria-labelledby="past-title"><div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>これまでの取り組み</p><div><h2 id="past-title">これまでの活動。</h2><p>紹介資料に掲載された、過去の取り組みの一部です。現在の開催予定を示すものではありません。</p></div></div>{activities.map(activity => <article key={activity.id} id={activity.id} className={styles.activityDetail}><p className={styles.eyebrow}>{activity.category}</p><div><h3>{activity.title}</h3><p>{activity.description}</p><p className={styles.note}>{activity.source}</p></div></article>)}</section>
    <SocialLink /><JoinBanner />
  </main>;
}
