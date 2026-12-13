import Image from "next/image";
import styles from "./opening-hero.module.css";

function CoffeePortrait() {
  return (
    <div className={styles.art}>
      <span className={styles.signature} aria-hidden="true">MACHINE ECONOMICS　 /　 RITSUMEIKAN UNIVERSITY</span>
      <Image
        className={styles.photo}
        src="/photos/coffee-portrait.webp"
        alt="コーヒーカップを手にした研究会のメンバー"
        width={952}
        height={1105}
        sizes="(max-width: 760px) 77vw, 43vw"
        loading="eager"
        fetchPriority="high"
      />
    </div>
  );
}

export function OpeningHero() {
  return (
    <section className={styles.opening} aria-labelledby="hero-title">
      <div className={styles.copy}>
        <p className={styles.label}>立命館大学 経済学AI研究会</p>
        <h1 id="hero-title">一緒に<br /><span>コーヒーを</span><br />飲もう</h1>
        <p className={styles.intro}>コーヒーで一服。<br />俺たちの時間はここから始まる。</p>
      </div>
      <CoffeePortrait />
      <div className={styles.cue} aria-hidden="true">
        <span>01 / 03</span><span>SCROLL TO NEXT　↓</span>
      </div>
    </section>
  );
}
