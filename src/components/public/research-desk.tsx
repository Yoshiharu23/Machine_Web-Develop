import styles from "./site.module.css";

/** 学ぶテーマを描いた図案。実際の分析結果や会員のノートではない。 */
export function ResearchDesk() {
  return <figure className={styles.researchDesk}>
    <div className={styles.deskArtwork} role="img" aria-label="企業価値への問い、データの散布図、制作のアイデアが重なる研究ノートのイラスト">
      <div className={styles.graphPaper} aria-hidden="true">
        <span className={styles.paperLabel}>データで確かめる</span>
        <svg viewBox="0 0 300 180" fill="none"><path d="M30 15V155H285" stroke="currentColor" strokeWidth="2" /><path d="M44 139L262 38" stroke="#b63826" strokeWidth="3" strokeDasharray="7 6" />{[[53,126],[78,140],[96,97],[120,115],[139,84],[164,103],[183,61],[212,73],[235,32],[259,58]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="5" fill="currentColor" />)}</svg>
        <p>仮説 → 分析 → 発見</p>
      </div>
      <div className={styles.questionPaper} aria-hidden="true"><span className={styles.paperLabel}>まずは、ひとつの問い。</span><p>企業の価値は、<br />何で決まる？</p><svg viewBox="0 0 300 32" fill="none"><path d="M8 19Q90 5 286 13M185 27L276 21" stroke="#b63826" strokeWidth="3" strokeLinecap="round" /></svg></div>
      <div className={styles.makingNote} aria-hidden="true"><svg viewBox="0 0 80 55" fill="none"><path d="M25 10L8 27L25 44M55 10L72 27L55 44M46 4L34 50" stroke="currentColor" strokeWidth="3" /></svg><p>自分たちで<br /><strong>つくってみる。</strong></p></div>
    </div>
    <figcaption>経済学も、コードも。興味のあるところから。</figcaption>
  </figure>;
}
