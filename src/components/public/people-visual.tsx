import Image from "next/image";
import styles from "./people-visual.module.css";

export function PeopleVisual() {
  return <div className={styles.art}>
    <div className={styles.angle} aria-hidden="true" />
    <Image className={styles.scene} src="/photos/study-session.webp" width={1477} height={1108} sizes="(max-width: 760px) 40vw, 250px" alt="資料を囲んで話し合う仲間" />
    <Image className={styles.person} src="/photos/member-speaker.webp" alt="マイクを手に話すサークルのメンバー" width={1024} height={1365} sizes="(max-width: 760px) 104vw, (max-width: 1600px) 44vw, 685px" loading="eager" fetchPriority="high" />
    <div className={styles.notes}>
      <p>データから学ぶ<span>仮説 → 分析 → 発見</span></p>
      <p>まずは、ひとつの問い。<span>企業の価値は、何で決まる？</span></p>
      <p>自分たちで<span>つくってみる。</span></p>
    </div>
  </div>;
}
