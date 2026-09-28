import type { Metadata } from "next";
import { ContactDetails } from "@/components/contact-details";
import { StatePanel } from "@/components/ui/state-panel";
import styles from "@/components/ui/ui.module.css";
export const metadata: Metadata = { title: "お問い合わせ" };
export default function ContactPage() {
  return <main id="main-content" tabIndex={-1} className={styles.standalone}>
    <StatePanel title="お問い合わせ" heading="h1" label="CONTACT"><ContactDetails /></StatePanel>
  </main>;
}
