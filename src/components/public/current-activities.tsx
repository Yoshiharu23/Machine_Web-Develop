import { activityVenue, circleFacts, currentActivities } from "@/features/public/content";
import styles from "./site.module.css";

export function CurrentActivities({ departmentId }: { departmentId?: string }) {
  const items = currentActivities.filter(item => !departmentId || item.departmentId === departmentId);
  if (items.length === 0) return null;
  return <section id="current-activities" className={`${styles.section} ${styles.currentActivities}`} aria-labelledby="current-title">
    <div className={styles.sectionHeading}><p className={styles.eyebrow}>現在の活動</p><div><h2 id="current-title">現在の研究テーマ</h2><p className={styles.venue}>活動場所：<br />{activityVenue.split(" ").map(part => <span key={part}>{part}{" "}</span>)}</p></div></div>
    <div className={styles.currentRows}>{items.map(item => <article key={item.departmentId} className={styles.currentRow} aria-label={item.name}><p className={styles.meetingDay}>{item.day}<span>{item.periods}</span></p><div><h3>{item.name}</h3><p>{item.topic}</p>{"description" in item && <p className={styles.currentDetail}>{item.description}</p>}</div></article>)}</div>
    <p className={styles.note}>{circleFacts.confirmedAt}</p>
  </section>;
}
