import { notFound } from "next/navigation";
import { ContactIntakeForm } from "@/components/contact/intake-form";
export const dynamic = "force-dynamic";
export const metadata = { title: "問い合わせ入力確認", robots: { index: false, follow: false } };
export default function ContactPreviewPage() {
  // 公開受付のスイッチには使わない。本番ビルドでは必ず404。
  if (process.env.NODE_ENV !== "development") notFound();
  return <main id="main-content" tabIndex={-1}><ContactIntakeForm /></main>;
}
