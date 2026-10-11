import { slackDmConfig } from "./dm-config";
import styles from "./dm.module.css";

type Config = NonNullable<ReturnType<typeof slackDmConfig>>;
export function SlackDmDetails({ config }: { config: Config }) {
  return <section aria-labelledby="slack-dm-title">
    <h2 id="slack-dm-title">Slackでお問い合わせ</h2>
    <p>担当者の「メッセージ」からご相談ください。</p>
    <p className={styles.note}>初めての方は、先に<a href={config.inviteUrl} target="_blank" rel="noopener noreferrer">専用Slackに参加</a>してください。</p>
    <a className={styles.primary} href={config.profileUrl} target="_blank" rel="noopener noreferrer">Slackで問い合わせる<span className={styles.caption}>別タブで開きます</span></a>
  </section>;
}
