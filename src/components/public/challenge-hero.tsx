import Image from "next/image";
import styles from "./challenge-hero.module.css";

export function ChallengeHero() {
  return <section id="challenge" className={styles.stage} aria-labelledby="challenge-title">
    <div className={styles.backdrop} aria-hidden="true" />
    <div className={styles.masthead}><span>MACHINE ECONOMICS</span><span>02 / 02 — OUR ENERGY</span></div>
    <div className={styles.copy}>
      <p className={styles.kicker}>ひとりの「やってみたい」から。</p>
      <h2 id="challenge-title"><span>その熱量が、</span><span>次の挑戦を</span><span className={styles.accent}>動かす。</span></h2>
      <p className={styles.description}>問いを立てる。語り合う。<br />自分の手で、形にする。<br />一人の好奇心が、仲間の挑戦につながっていく。<br />マシンエコノミクスは、そんな熱量が集まる場所です。</p>
      <a href="#current-activities" className={styles.link}>私たちの活動へ <span aria-hidden="true">↓</span></a>
    </div>
    <div className={styles.portrait}>
      <span className={styles.outlineWord} aria-hidden="true">IGNITE</span>
      <Image src="/photos/member-challenger.webp" alt="マイクを手に、自分の考えを伝えるサークルのメンバー" width={1086} height={1448} sizes="(max-width: 760px) 110vw, 68vw" className={styles.person} />
    </div>
    <div className={styles.footer} aria-hidden="true"><span>CURIOSITY INTO ACTION.</span><span>学ぶ。その先へ。</span></div>
  </section>;
}
