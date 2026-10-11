import { slackDmConfig } from "./dm-config";
import styles from "./dm.module.css";

type Config = NonNullable<ReturnType<typeof slackDmConfig>>;
export function SlackDmDetails({ config }: { config: Config }) {
  return <section aria-labelledby="slack-dm-title">
    <h2 id="slack-dm-title">Slackでお問い合わせ</h2>
    <p>参加後、担当者にDMでご相談ください。</p>
    <a className={styles.primary} href={config.inviteUrl} target="_blank" rel="noopener noreferrer">Slackに参加する<span className={styles.caption}>別タブで開きます</span></a>
  </section>;
}
