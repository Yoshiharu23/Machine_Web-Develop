import { notFound } from "next/navigation";
import { slackContactConfig } from "@/features/contact-slack/config";
import { SlackContactForm } from "@/features/contact-slack/form";
export const dynamic = "force-dynamic";
export const metadata = { title: "お問い合わせ", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default function SlackContactPage() {
  const config = slackContactConfig(process.env); if (!config) notFound();
  return <main id="main-content" tabIndex={-1}><SlackContactForm local={config.local} /></main>;
}
