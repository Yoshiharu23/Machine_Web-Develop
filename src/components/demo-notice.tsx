import styles from "./demo-notice.module.css";

export function DemoNotice() {
  return (
    <aside aria-label="デモについて" className={styles.notice}>
      <span className={styles.badge}>DEMO</span>
      <p>開発中です。資料の表示内容はサンプルで、実際の資料閲覧はまだ利用できません。</p>
    </aside>
  );
}
