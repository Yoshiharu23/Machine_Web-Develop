import { slackDmConfig } from "./dm-config";
import styles from "./dm.module.css";

type Config = NonNullable<ReturnType<typeof slackDmConfig>>;
export function SlackDmDetails({ config }: { config: Config }) {
  return <section aria-labelledby="slack-dm-title">
    <h2 id="slack-dm-title">Slackでお問い合わせ</h2>
    <p>入会前のご質問や活動についてのご相談は、担当者へのダイレクトメッセージ（DM）で受け付けています。</p>
    <ol className={styles.steps}>
      <li><h3>問い合わせ専用Slackに参加する</h3>
        <p>初めての方は、Slackへの登録・ログインが必要です。参加済みの方は次へ進んでください。</p>
        <a className={styles.primary} href={config.inviteUrl} target="_blank" rel="noopener noreferrer">問い合わせ専用Slackに参加する<span className={styles.caption}>（別タブで開きます）</span></a>
      </li>
      <li><h3>担当者にDMを送る</h3>
        <p>担当者：<strong>{config.name}</strong></p>
        <a className={styles.secondary} href={config.dmUrl}>Slackアプリで担当者へのDMを開く</a>
        <p>アプリを使わない場合や開けない場合は、<a href={config.workspaceUrl} target="_blank" rel="noopener noreferrer">ブラウザーでSlackを開き（別タブ）</a>、新規メッセージの宛先で「{config.name}」を検索してください。</p>
      </li>
    </ol>
    <p>相談内容は公開チャンネルに書かず、担当者へのDMでお送りください。送信後はSlackで返信をお待ちください。</p>
    <p className={styles.note}>このページでは相談内容を送信・保存しません。参加リンクが無効な場合は、このページでの案内更新をお待ちください。</p>
  </section>;
}
