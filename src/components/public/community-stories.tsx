import { communityActivities } from "@/features/public/content";
import { communityPhotos, PhotoStory } from "./photo-story";
import photoStyles from "./photo-story.module.css";
import styles from "./site.module.css";

export function CommunityStories({ detailed = false }: { detailed?: boolean }) {
  return <div className={photoStyles.stack}>{communityActivities.map((activity, index) => <article data-reveal key={activity.id} id={activity.id}>
    <PhotoStory photo={communityPhotos[activity.id]} title={activity.title} eyebrow={`0${index + 1} / 大学・地域とのつながり`}>
      <div className={photoStyles.copy}><p>{activity.text}</p>{detailed && <><p>{activity.detail}</p><p className={styles.articleDate}>{activity.dateType}：<time dateTime={activity.date}>{activity.dateLabel}</time></p><a href={activity.href} className={styles.textLink} target="_blank" rel="noopener noreferrer">{activity.sourceLabel} <span aria-hidden="true">↗</span><span className={styles.srText}>（新しいタブで開きます）</span></a><p className={styles.note}>{activity.sourceNote}</p></>}</div>
    </PhotoStory>
  </article>)}</div>;
}
