import { notFound, redirect } from "next/navigation";
import { slackContactConfig } from "@/features/contact-slack/config";
import { SlackContactForm } from "@/features/contact-slack/form";
export const dynamic = "force-dynamic";
export const metadata = { title: "お問い合わせ", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default function SlackContactPage() {
  if (process.env.CONTACT_SLACK_DM_ENABLED === "1") redirect("/contact");
  const config = slackContactConfig(process.env); if (!config) notFound();
  return <main id="main-content" tabIndex={-1}><SlackContactForm local={config.local} /></main>;
}
