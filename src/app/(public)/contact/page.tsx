import { slackDmConfig } from "@/features/contact-slack/dm-config";
import { SlackDmDetails } from "@/features/contact-slack/dm-details";
import { slackContactConfig } from "@/features/contact-slack/config";
import { SlackContactForm } from "@/features/contact-slack/form";
import type { Metadata } from "next";
import Link from "next/link";
import { ContactDetails } from "@/components/contact-details";
import { SocialLink } from "@/components/public/social-link";
import styles from "@/components/public/site.module.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "お問い合わせ", description: "マシンエコノミクスへの質問・参加相談・お問い合わせについて。" };
export default function ContactPage() {
  const dm = slackDmConfig(process.env);
  const config = slackContactConfig(process.env);
  if (config) return <main id="main-content" tabIndex={-1}><SlackContactForm local={config.local} /></main>;
  return <main id="main-content" tabIndex={-1}>
    <header className={styles.pageHeader}><nav aria-label="パンくず" className={styles.breadcrumb}><Link href="/">ホーム</Link><span>/</span><span>お問い合わせ</span></nav><p className={styles.eyebrow}>参加・お問い合わせ</p><h1>お問い合わせ</h1><p className={styles.intro}>{dm ? "参加について、活動について。会員でない方もお気軽にご相談ください。" : "参加について、活動について。お問い合わせの受付開始に向けて準備を進めています。"}</p></header>
    <div className={styles.contact}><div className={styles.contactStatus}>{dm ? <SlackDmDetails config={dm} /> : <ContactDetails />}</div><section className={styles.contactTopics} aria-labelledby="information-title"><h2 id="information-title">サークルを知りたい方へ</h2><p>理念や3つの部門、これまでの活動は公開ページからご覧いただけます。AI・データ部門とファイナンス部門の活動日・場所は、活動紹介に掲載しています。{dm ? "参加についてのご質問もSlackで受け付けています。" : "参加条件とお問い合わせ窓口は案内を準備しています。"}</p><Link href="/activities#current-activities" className={styles.textLink}>現在の活動を見る <span aria-hidden="true">→</span></Link></section></div><SocialLink />
  </main>;
}
