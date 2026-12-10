# 公開サイトのデザインと写真

[B15-02 / #114](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/114) で、[参考サイト](https://koga-all.co.jp/) の太いゴシック体、人物・写真中心の構成とスクロール演出を参考に刷新。配色はユーザー指定に合わせ、赤紫（主色 #8d285f）・白・淡いピンクを基調とする。参照先の写真・ロゴ・コピーは使用しない。文字の大きさは [KOGA LOGISTICS](https://koga-log.co.jp/) も参考に、全公開ページの見出し・本文を拡大。既存の紹介文とリンクは維持する。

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

- トップの構成は `src/app/(public)/page.tsx`、人物と図形は `src/components/public/people-visual.tsx` と `people-visual.module.css`。
- 公開ページの色は `public-shell.module.css`、ページ別スタイルは `site.module.css`。会員ページのグローバルCSSは変更しない。
- 写真を差し替える際は画像の寸法と代替テキストを更新する。人物の透過素材はアルファチャンネルを維持する。
- PC・スマートフォン、320px幅、キーボードでのFAQ操作、部門と問い合わせへのリンクを確認する。
- DB変更や環境変数の追加は不要。通常のPRレビュー・CI確認・デプロイ手順に従う。

## フォントと動き

- Noto Sans JP Variable（@fontsource-variable/noto-sans-jp 5.3.2、OFL-1.1）を公開レイアウトで読み込み、サイト自身から配信する。閲覧時のGoogle Fontsへの接続は不要。会員画面のフォントは変更しない。
- トップの人物・写真・見出しは約1秒以内に順番に登場する。見出し・写真・部門紹介はスクロールで一度だけ、650msで表示する。リンクの矢印と写真にはホバー時の動きを付ける。
- スクロール量や速度を上書きせず、繰り返し続けるアニメーションは設けない。
- OSの「視差効果を減らす」（prefers-reduced-motion）ではCSSとJavaScript両方の演出を停止し、設定の切り替え時にも進行中のスクロール演出を取り消す。キーボードでフォーカスしたときも表示演出を取り消す。
- 本文は最初から表示されるHTMLとして出力する。JavaScript無効時・アニメーションAPI非対応時も本文とリンクを利用できる。

- トップ、サークル紹介、3部門、活動紹介、公開予定、お問い合わせは公開シェルの色・文字サイズを共有する。見出しは画面幅に応じて拡縮し、本文は18〜22pxを基準とする。

## 部門の図

- トップの部門一覧と各部門の詳細は `src/components/public/field-graphic.tsx` を共有する。
- ファイナンスは貸借対照表（B/S）・損益計算書（P/L）・キャッシュフロー計算書（C/F）の概念図。図形の比率は実在企業の数値を表さない。
- AI・データは入力層・2つの隠れ層・出力層のニューラルネットワークの概念図。赤紫の配色と読み上げ用の説明を付ける。
- アプリ開発はHTML・CSS・JavaScript・Terraformを2列に配置する。アイコンは [Devicon](https://github.com/devicons/devicon) のオリジナルSVGを変更せず保存。名前はHTMLのテキストで併記し、画像は装飾扱いにする。
- アイコンの取得元は `https://raw.githubusercontent.com/devicons/devicon/master/icons/<name>/<name>-original.svg`（name: html5, css3, javascript, terraform）。2026-12-10取得。MITライセンスの全文は [public/icons/technologies/LICENSE.txt](../public/icons/technologies/LICENSE.txt) に同梱。外部CDNへの実行時の接続や依存パッケージの追加はない。

## 写真を中心とした活動紹介（2026-12-10）

現在の活動・3部門・立命の家・草津市キャンパスツアーを、大きな写真と白い見出しで紹介する。説明本文は写真の下に置き、暗いグラデーションで見出しの読みやすさを確保する。トップ・活動ページ・部門詳細で共通のPhotoStoryを使う。既存の原稿・曜日・時限・場所・出典リンクは維持する。

追加写真はユーザー提供の「写真」フォルダーからWebPへ縮小し、位置情報などのメタデータを含めない。`discussion-session.webp` は `IMG_9946.jpg`、`community-workshop.webp` は `LINE_ALBUM_立命の家 2026年度_260807_6.jpg`。各部門の写真はサークルの活動風景として掲載し、部門の撮影日を断定しない。立命の家は2026年度の写真と2025年度の報告を区別する。キャンパスツアー当日の写真は特定できていないため、ユーザー確認に従い既存の学習写真を使い、当日の写真でない旨を明記する。参照サイトの写真・文章は転用しない。
