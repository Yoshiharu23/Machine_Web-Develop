import { notFound } from "next/navigation";
import { contactLocalEnabled } from "@/lib/contact/local";
import { ContactConversation } from "@/components/contact/conversation";
export const dynamic = "force-dynamic";
export const metadata = { title: "問い合わせのローカル検証", robots: { index: false, follow: false } };
export default function LocalContactPage() {
  if (!contactLocalEnabled()) notFound();
  return <main id="main-content" tabIndex={-1}><ContactConversation /></main>;
}
