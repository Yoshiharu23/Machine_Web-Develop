import Image from "next/image";
import styles from "./poster.module.css";

/** Decorative collage is separate from the accessible, selectable page copy. */
export function PeoplePoster() {
  return <div className={styles.art}>
    <div className={styles.symbols} aria-hidden="true">
      <span className={styles.sum}>∑</span><span className={styles.asterisk}>✳</span>
      <span className={styles.braces}>{"{ }"}</span><span className={styles.infinity}>∞</span>
      <span className={styles.disc} /><span className={styles.stripes} />
      <svg className={styles.line} viewBox="0 0 420 480" fill="none"><path d="M80 30C400 0 80 170 350 200S10 300 260 440" stroke="currentColor" strokeWidth="18" /></svg>
    </div>
    <Image className={styles.person} src="/photos/member-speaker.webp" alt="マイクを手に話すサークルのメンバー" width={1024} height={1365} sizes="(max-width: 760px) 85vw, 540px" loading="eager" fetchPriority="high" />
    <p className={styles.dataLabel}>データから学ぶ<br /><span>仮説 → 分析 → 発見</span></p>
    <p className={styles.makeLabel}>自分たちで<br /><strong>つくってみる。</strong></p>
  </div>;
}
