import Image from "next/image";
import type { ReactNode } from "react";
import type { DepartmentId } from "@/features/departments/data";
import styles from "./photo-story.module.css";

export type ActivityPhoto = { src: string; alt: string; caption: string; position?: string };
export const departmentPhotos: Record<DepartmentId, ActivityPhoto> = {
  finance: { src: "/photos/finance-department.webp", alt: "教室の机を囲み、資料を見ながら話し合うファイナンス部門の仲間", caption: "写真：ファイナンス部門の活動風景", position: "center 65%" },
  "ai-data": { src: "/photos/ai-department.webp", alt: "パソコンを広げて机を囲み、一緒に学ぶAI・データ部門の仲間", caption: "写真：AI・データ部門の活動風景", position: "center 50%" },
  "app-development": { src: "/photos/programming-session.webp", alt: "パソコンを持ち寄って学ぶサークルの活動風景", caption: "写真：サークルの学習・交流風景" },
};
export const valuationPhoto: ActivityPhoto = { src: "/photos/finance-valuation.webp", alt: "企業価値評価の活動で、発表者の話を聞きながら学ぶサークルの仲間", caption: "写真：企業価値評価の活動風景", position: "70% 30%" };

export const communityPhotos: Record<string, ActivityPhoto> = {
  "ritsumei-no-ie": { src: "/photos/community-workshop.webp", alt: "2026年度の立命の家で子どもたちが机を囲んで体験企画に取り組む様子", caption: "写真：2026年度の立命の家（本文の2025年度の開催報告とは異なります）" },
  "kusatsu-tour": { src: "/photos/kusatsu-tour-workshop.webp", alt: "草津市キャンパスツアーで、参加者が教室の机を囲み体験企画の説明を聞く様子", caption: "写真：草津市キャンパスツアーの活動風景", position: "center 65%" },
};

export function PhotoStory({ photo, title, eyebrow, heading: Heading = "h3", titleId, children }: {
  photo: ActivityPhoto; title: string; eyebrow: string; heading?: "h2" | "h3"; titleId?: string; children?: ReactNode;
}) {
  return <div className={styles.story}>
    <figure className={styles.figure}>
      <div className={styles.scene}>
        <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 760px) 88vw, 44vw" style={{ objectPosition: photo.position }} />
        <div className={styles.overlay}><p className={styles.kicker}>{eyebrow}</p><Heading id={titleId} className={styles.title}>{title}</Heading></div>
      </div>
      <figcaption className={styles.caption}>{photo.caption}</figcaption>
    </figure>
    {children && <div className={styles.content}>{children}</div>}
  </div>;
}
