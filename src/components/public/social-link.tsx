import { instagramUrl } from "@/features/public/content";
import styles from "./site.module.css";

export function SocialLink() {
  return <section className={styles.social} aria-labelledby="instagram-title"><div><p className={styles.eyebrow}>FOLLOW OUR CURIOSITY</p><h2 id="instagram-title">日々の活動は、Instagramへ。</h2><p>マシンエコノミクスの公式アカウントもご覧ください。</p></div><a href={instagramUrl} className={styles.textLink} target="_blank" rel="noopener noreferrer">@bkc_mceconomics <span aria-hidden="true">↗</span><span className={styles.srText}>（新しいタブで開きます）</span></a></section>;
}
