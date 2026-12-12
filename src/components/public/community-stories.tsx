import Image from "next/image";
import { communityActivities } from "@/features/public/content";
import { communityPhotos, PhotoStory } from "./photo-story";
import photoStyles from "./photo-story.module.css";
import styles from "./site.module.css";

const tourGallery = [
  { src: "/photos/kusatsu-tour-board.webp", width: 1000, height: 1333, alt: "キャンパスツアーの体験企画で使うすごろくと机を囲むメンバー", caption: "体験企画のすごろく" },
  { src: "/photos/kusatsu-tour-members-1.webp", width: 1000, height: 1333, alt: "キャンパスツアーの教室で集まったサークルメンバー", caption: "活動をともにつくる仲間" },
  { src: "/photos/kusatsu-tour-members-2.webp", width: 1200, height: 900, alt: "体験企画の道具を囲んだキャンパスツアーのサークルメンバー", caption: "教室での集合写真" },
];

export function CommunityStories({ detailed = false }: { detailed?: boolean }) {
  return <div className={photoStyles.stack}>{communityActivities.map((activity, index) => <article data-reveal key={activity.id} id={activity.id}>
    <PhotoStory photo={communityPhotos[activity.id]} title={activity.title} eyebrow={`0${index + 1} / 大学・地域とのつながり`}>
      <div className={photoStyles.copy}><p>{activity.text}</p>{detailed && <><p>{activity.detail}</p><p className={styles.articleDate}>{activity.dateType}：<time dateTime={activity.date}>{activity.dateLabel}</time></p><a href={activity.href} className={styles.textLink} target="_blank" rel="noopener noreferrer">{activity.sourceLabel} <span aria-hidden="true">↗</span><span className={styles.srText}>（新しいタブで開きます）</span></a><p className={styles.note}>{activity.sourceNote}</p></>}</div>
      {detailed && activity.id === "kusatsu-tour" && <div className={photoStyles.gallery} aria-label="草津市キャンパスツアーの写真">{tourGallery.map(photo => <figure key={photo.src}><Image src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} sizes="(max-width: 760px) 88vw, 30vw" /><figcaption className={photoStyles.caption}>{photo.caption}</figcaption></figure>)}</div>}
    </PhotoStory>
  </article>)}</div>;
}
