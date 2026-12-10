# 公開サイトのデザインと写真

[B15-02 / #114](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/114) で、[参考サイト](https://nbgcp.com/) の人物中心の構成、生成りとオリーブの配色、大きな文字を参考に刷新。参照先の写真・ロゴ・コピーは使用しない。既存の紹介文とリンクは維持する。

## 素材

ユーザーが公開ページ用に提供した「写真」フォルダから使用。元写真を上書きせず、WebP形式で `public/photos/` に保存。位置情報などのEXIFは含めない。

| ファイル | 元写真 | 用途・処理 |
| --- | --- | --- |
| member-speaker.webp | S__18858013_0.jpg | トップの人物。組み込みimagegenで背景を透過化。ポーズ変更なし。透過を保ってWebPへ変換 |
| study-session.webp | IMG_6535.JPG | 学び方の活動写真。縮小・WebP変換 |
| programming-session.webp | IMG_3606.JPG | 学び方の活動写真。縮小・WebP変換 |
| community.webp | LINE_ALBUM_立命の家 2026年度_260807_28.jpg | 地域との活動写真。WebP変換。本文にある2025年の活動記録とは別の2026年度の写真 |

切り抜きの指示：提供写真の人物とマイクのみを抽出し、透明背景にする。顔・髪・表情・手の位置・服装・写真の質感を維持。教室・投影文字・壁の影を除去し、物や文字を追加しない。

## 更新方法

- トップの構成は `src/app/(public)/page.tsx`、人物と図形は `src/components/public/people-poster.tsx` と `poster.module.css`。
- 公開ページの色は `public-shell.module.css`、ページ別スタイルは `site.module.css`。会員ページのグローバルCSSは変更しない。
- 写真を差し替える際は画像の寸法と代替テキストを更新する。人物の透過素材はアルファチャンネルを維持する。
- PC・スマートフォン、320px幅、キーボードでのFAQ操作、部門と問い合わせへのリンクを確認する。
- DB変更や環境変数の追加は不要。通常のPRレビュー・CI確認・デプロイ手順に従う。
