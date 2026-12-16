import Image from "next/image";
import { communityActivities } from "@/features/public/content";
import { CommunityScene } from "./community-scene";
import styles from "./community-scene.module.css";
import siteStyles from "./site.module.css";

const galleries = {
  "ritsumei-no-ie": [
    { src: "/photos/community.webp", width: 1477, height: 1108, alt: "2026年度の立命の家で講堂に集まった子どもたちと大学生" },
    { src: "/photos/community-workshop.webp", width: 1477, height: 1108, alt: "立命の家の教室で投資すごろくを楽しむ子どもたち" },
    { src: "/photos/community-chalkboard.webp", width: 1477, height: 1108, alt: "立命の家の投資モノポリーを紹介する黒板のイラスト" },
  ],
  "kusatsu-tour": [
    { src: "/photos/kusatsu-tour-workshop.webp", width: 1600, height: 1200, alt: "草津市キャンパスツアーの教室で体験企画の説明を聞く参加者" },
    { src: "/photos/kusatsu-tour-members-1.webp", width: 1000, height: 1333, alt: "草津市キャンパスツアーの教室で集まったサークルメンバー" },
    { src: "/photos/kusatsu-tour-members-2.webp", width: 1200, height: 900, alt: "体験企画の道具を囲む草津市キャンパスツアーのメンバー" },
  ],
  "bkc-festival": [
    { src: "/photos/bkc-festival-classroom.webp", width: 1280, height: 720, alt: "BKC学園祭で仮想投資ゲームのグラフをスクリーンに映した教室" },
    { src: "/photos/bkc-festival-display.webp", width: 1280, height: 720, alt: "ゲーム画面を表示した大型モニターと、教室の机を囲む来場者" },
    { src: "/photos/bkc-festival-game.webp", width: 1280, height: 720, alt: "参加者と一緒にパソコンをのぞき込むマシンエコノミクスのメンバー" },
  ],
};

export function CommunityStories({ detailed = false }: { detailed?: boolean }) {
  return <div className={styles.stack}>{communityActivities.map((activity, index) => (
    <CommunityScene key={activity.id} id={activity.id}>
      <div className={styles.photos}>
        {galleries[activity.id].map((photo, photoIndex) => (
          <figure key={photo.src} className={styles.photo} data-community-photo={photoIndex + 1}>
            <Image {...photo} alt={photo.alt} sizes={photoIndex === 0
              ? "(max-width: 760px) min(88vw, 540px), 32vw"
              : "(max-width: 760px) min(57vw, 350px), 32vw"} />
          </figure>
        ))}
      </div>
      <div className={styles.copy}>
        <p className={styles.eyebrow}>0{index + 1} / 大学・地域とのつながり</p>
        <h3 id={`${activity.id}-title`}>{activity.id === "kusatsu-tour" ? <>草津市<br />キャンパスツアー</> : activity.title}</h3>
        <p className={styles.lead}>{activity.text}</p>
        {detailed && <div className={styles.details}>
          <p>{activity.detail}</p>
          <p className={styles.date}>{activity.dateType}：<time dateTime={activity.date}>{activity.dateLabel}</time></p>
          <a href={activity.href} className={styles.source} target="_blank" rel="noopener noreferrer">{activity.sourceLabel} <span aria-hidden="true">↗</span><span className={siteStyles.srText}>（新しいタブで開きます）</span></a>
          <p className={styles.note}>{activity.sourceNote}</p>
        </div>}
      </div>
      <p className={styles.caption}>{activity.caption}</p>
    </CommunityScene>
  ))}</div>;
}
