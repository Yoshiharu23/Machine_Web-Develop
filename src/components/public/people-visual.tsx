import Image from "next/image";
import styles from "./people-visual.module.css";

export function PeopleVisual() {
  return <div className={styles.art}>
    <div className={styles.visual}>
      <div className={styles.angle} aria-hidden="true" />
      <Image className={styles.person} src="/photos/learning-group.webp" alt="学び合う4人のサークルメンバー" width={1949} height={807} sizes="(max-width: 760px) 88vw, 66vw" fetchPriority="high" loading="eager" />
    </div>
    <div className={styles.notes}>
      <p>データから学ぶ<span>仮説 → 分析 → 発見</span></p>
      <p>まずは、ひとつの問い。<span>企業の価値は、何で決まる？</span></p>
      <p>自分たちで<span>つくってみる。</span></p>
    </div>
  </div>;
}
