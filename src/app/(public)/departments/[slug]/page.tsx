import { RecordPhoto } from "@/components/public/record-photo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicDepartments, universityArticles } from "@/features/public/content";
import { PhotoStory, departmentPhotos } from "@/components/public/photo-story";
import photoStyles from "@/components/public/photo-story.module.css";
import { FieldGraphic } from "@/components/public/field-graphic";
import { CurrentActivities } from "@/components/public/current-activities";
import { JoinBanner } from "@/components/public/join-banner";
import styles from "@/components/public/site.module.css";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return publicDepartments.map(({ id }) => ({ slug: id })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const department = publicDepartments.find(item => item.id === slug);
  if (!department) notFound();
  return { title: department.name, description: department.description };
}
export default async function DepartmentPage({ params }: Props) {
  const { slug } = await params;
  const department = publicDepartments.find(item => item.id === slug);
  if (!department) notFound();
  const articles = universityArticles.filter(article => article.field === department.id);
  return <main id="main-content" tabIndex={-1}>
    <header data-reveal className={styles.pageHeader}><nav aria-label="パンくず" className={styles.breadcrumb}><Link href="/">ホーム</Link><span>/</span><Link href="/#departments">3つの部門</Link><span>/</span><span>{department.name}</span></nav><p className={styles.eyebrow}>FIELD {department.number} / {department.english}</p><h1>{department.name}</h1><p className={styles.intro}>{department.lead}</p></header>
    <CurrentActivities departmentId={department.id} />
    <section data-reveal className={styles.section} aria-labelledby="question-title"><PhotoStory photo={departmentPhotos[department.id]} eyebrow="こんな問いから" title={department.question} heading="h2" titleId="question-title"><div className={photoStyles.description}><div className={photoStyles.graphic}><FieldGraphic field={department.id} /></div><div className={photoStyles.copy}><p>{department.description}</p><ul className={styles.topicList} aria-label="学ぶテーマ">{department.topics.map(topic => <li key={topic}>{topic}</li>)}</ul></div></div></PhotoStory></section>
    <section className={`${styles.section} ${styles.departmentsSection}`} aria-labelledby="steps-title"><div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>学びの進め方</p><div><h2 id="steps-title">興味を、実践へ。</h2><p>学びを進める一例です。関心や理解度に合わせて探究を深めます。</p></div></div><ol className={styles.steps}>{department.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
    <section className={`${styles.section} ${styles.split}`} aria-labelledby="connection-title"><div><p className={styles.eyebrow}>ほかの分野とつながる</p><h2 id="connection-title">分野を越えると、<br />見えてくるもの。</h2></div><p className={styles.prose}>{department.connection}</p></section>
    {articles.length > 0 && <section className={styles.section} aria-labelledby="related-title"><div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>関連する活動</p><h2 id="related-title">学びにつながる活動。</h2></div>{articles.map(article => <article className={styles.activityDetail} key={article.id}><RecordPhoto id={article.id} /><p className={styles.articleDate}>大学記事掲載日<br /><time dateTime={article.date}>{article.dateLabel}</time></p><div><h3>{article.title}</h3><p>{article.description}</p><Link href={`/activities#${article.id}`} className={styles.textLink}>活動と紹介記事を見る <span aria-hidden="true">→</span></Link></div></article>)}</section>}
    <nav aria-label="ほかの部門" className={styles.departmentLinks}>{publicDepartments.filter(item => item.id !== department.id).map(item => <Link key={item.id} href={`/departments/${item.id}`} className={styles.textLink}>{item.name} <span aria-hidden="true">↗</span></Link>)}</nav><JoinBanner />
  </main>;
}
