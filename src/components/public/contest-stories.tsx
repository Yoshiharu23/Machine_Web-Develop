import Link from "next/link";
import { activities, cfa2026, universityArticles } from "@/features/public/content";
import { ContestCarousel } from "./contest-carousel";
import { RecordPhoto } from "./record-photo";
import { FieldGraphic } from "./field-graphic";
import styles from "./contest-carousel.module.css";
import siteStyles from "./site.module.css";

export function ContestStories() {
  const marketing = activities[1], cfa = universityArticles[0], stock = activities[0], lecture = universityArticles[1];
  return <ContestCarousel>
    <article><RecordPhoto id={marketing.id} /><div className={styles.copy}><p className={siteStyles.eyebrow}>{marketing.category} / 過去の活動</p><h3>{marketing.title}</h3><p>{marketing.description}</p><Link href={`/activities#${marketing.id}`} className={siteStyles.textLink}>マーケティング分析の活動を見る <span aria-hidden="true">↗</span></Link></div></article>
    <article><RecordPhoto id={cfa.id} /><div className={styles.copy}><p className={siteStyles.eyebrow}>企業分析への挑戦 / 大会実績</p><h3>{cfa.title}</h3><p>{cfa.description}</p><p className={siteStyles.articleDate}>大学記事掲載日 <time dateTime={cfa.date}>{cfa.dateLabel}</time></p><Link href={`/activities#${cfa.id}`} className={siteStyles.textLink}>実績と大学の紹介記事を見る <span aria-hidden="true">↗</span></Link></div></article>
    <article><RecordPhoto id={cfa2026.id} /><div className={styles.copy}><p className={siteStyles.eyebrow}>{cfa2026.category}</p><h3>{cfa2026.title}</h3><p>{cfa2026.description}</p><Link href={`/activities#${cfa2026.id}`} className={siteStyles.textLink}>2026年のCFAの活動を見る <span aria-hidden="true">↗</span></Link></div></article>
    <article><div className={styles.graphic}><FieldGraphic field="finance" /></div><div className={styles.copy}><p className={siteStyles.eyebrow}>{stock.category} / 過去の活動</p><h3>{stock.title}</h3><p>{stock.description}</p><Link href={`/activities#${stock.id}`} className={siteStyles.textLink}>日経STOCKリーグの活動を見る <span aria-hidden="true">↗</span></Link></div></article>
    <article><div className={styles.lecture} aria-hidden="true"><span>LECTURE / 2022.05.23</span><strong>DATA<br />SCIENCE</strong><span>データと、仕事と、その先へ。</span></div><div className={styles.copy}><p className={siteStyles.eyebrow}>{lecture.category} / 過去の活動</p><h3>{lecture.title}</h3><p>{lecture.description}</p><p className={siteStyles.articleDate}>大学記事掲載日 <time dateTime={lecture.date}>{lecture.dateLabel}</time></p><Link href={`/activities#${lecture.id}`} className={siteStyles.textLink}>講演会と大学の紹介記事を見る <span aria-hidden="true">↗</span></Link></div></article>
  </ContestCarousel>;
}
