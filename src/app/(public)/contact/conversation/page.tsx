import { notFound } from "next/navigation";
import { contactStagingConfig } from "@/lib/contact/local";
import { ContactConversation } from "@/components/contact/conversation";
export const dynamic = "force-dynamic";
export const metadata = { title: "お問い合わせ・共有検証", robots: { index: false, follow: false } };
export default function ContactConversationPage() {
  if (!contactStagingConfig()) notFound();
  return <main id="main-content" tabIndex={-1}><ContactConversation mode="staging" /></main>;
}
