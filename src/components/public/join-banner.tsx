import Link from "next/link";
import styles from "./site.module.css";
export function JoinBanner() {
  return <section className={styles.join} aria-labelledby="join-title"><div><p className={styles.eyebrow}>YOUR NEXT CURIOSITY</p><h2 id="join-title">次の「知りたい」を、<br />ここから。</h2><p>サークルや参加についてのご案内は、こちらから。<br />現在、お問い合わせ窓口を準備しています。</p></div><Link href="/contact" className={styles.primaryLink}>参加・お問い合わせの案内 <span aria-hidden="true">↗</span></Link></section>;
}
