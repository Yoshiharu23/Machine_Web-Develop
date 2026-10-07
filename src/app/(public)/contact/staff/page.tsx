import { notFound } from "next/navigation";
import { contactStaffConfig } from "@/lib/contact/local";
import { ContactStaff } from "@/components/contact/staff";
export const dynamic="force-dynamic";
export const metadata={title:"問い合わせ対応",robots:{index:false,follow:false}};
export default function ContactStaffPage(){
  const config = contactStaffConfig();
  if(!config)notFound();
  return <main id="main-content" tabIndex={-1}><ContactStaff mode={config.mode} /></main>;
}
