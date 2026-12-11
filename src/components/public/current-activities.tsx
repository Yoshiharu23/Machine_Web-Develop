import { activityVenue, circleFacts, currentActivities } from "@/features/public/content";
import { departmentPhotos, PhotoStory, valuationPhoto } from "./photo-story";
import photoStyles from "./photo-story.module.css";
import styles from "./site.module.css";

export function CurrentActivities({ departmentId }: { departmentId?: string }) {
  const items = currentActivities.filter(item => !departmentId || item.departmentId === departmentId);
  if (items.length === 0) return null;
  return <section id="current-activities" className={`${styles.section} ${styles.currentActivities}`} aria-labelledby="current-title">
    <div data-reveal className={styles.sectionHeading}><p className={styles.eyebrow}>現在の活動</p><div><h2 id="current-title">現在の活動</h2><p className={styles.venue}>活動場所：<br />{activityVenue.split(" ").map(part => <span key={part}>{part}{" "}</span>)}</p></div></div>
    <div className={photoStyles.stack}>{items.map(item => <article data-reveal key={item.departmentId} aria-label={item.name}>
      <PhotoStory photo={item.departmentId === "finance" ? valuationPhoto : departmentPhotos[item.departmentId]} title={item.topic} eyebrow={item.name}>
        <p className={photoStyles.schedule}><strong>{item.day}</strong><span>{item.periods}</span></p>
        <p className={photoStyles.currentDescription}>{item.description}</p>
      </PhotoStory>
    </article>)}</div>
    <p className={styles.note}>{circleFacts.confirmedAt}</p>
  </section>;
}
