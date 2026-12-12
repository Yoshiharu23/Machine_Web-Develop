import Image from "next/image";
import styles from "./record-photo.module.css";

const photos: Record<string, { src: string; alt: string; width: number; height: number }> = {
  "cfa-2026": { src: "/photos/cfa-2026.webp", alt: "2026年のCFA協会リサーチ・チャレンジで証書を手に並ぶメンバー", width: 1800, height: 1200 },
  marketing: { src: "/photos/marketing-analysis.webp", alt: "机を囲み、パソコンを使ってマーケティング分析に取り組む仲間", width: 1179, height: 1634 },
  cfa: { src: "/photos/cfa-challenge.webp", alt: "CFA Instituteの証書を掲げる参加メンバーの集合写真", width: 1179, height: 1155 },
};

export function RecordPhoto({ id }: { id: string }) {
  const photo = photos[id];
  if (!photo) return null;
  return <figure className={styles.photo}><Image {...photo} alt={photo.alt} sizes="(max-width: 760px) 88vw, 860px" /></figure>;
}
