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

現在の活動・3部門を、大きな写真と白い見出しで紹介する。地域活動は下記のスクロール構成に更新。説明本文は写真の下に置き、暗いグラデーションで見出しの読みやすさを確保する。現在の活動・部門紹介はトップ・活動ページ・部門詳細で共通のPhotoStoryを使う。既存の原稿・曜日・時限・場所・出典リンクは維持する。

追加写真はユーザー提供の「写真」フォルダーからWebPへ縮小し、位置情報などのメタデータを含めない。`discussion-session.webp` は `IMG_9946.jpg`、`community-workshop.webp` は `LINE_ALBUM_立命の家 2026年度_260807_6.jpg`。各部門の写真はサークルの活動風景として掲載し、部門の撮影日を断定しない。立命の家は2026年度の写真と2025年度の報告を区別する。キャンパスツアーには2026-12-12にユーザーが指定した当日の写真3枚を使用する。撮影年は確認されていないため、本文の2025年度報告と同年と断定しない。参照サイトの写真・文章は転用しない。

### 草津市キャンパスツアーの写真

- `kusatsu-tour-workshop.webp`：`IMG_4775.png`。トップと活動紹介のメイン写真。
- `kusatsu-tour-board.webp`：`IMG_4776.png`。体験企画のすごろく。
- `kusatsu-tour-members-1.webp`：`IMG_4777.jpg`。メンバーの集合写真。
- `kusatsu-tour-members-2.webp`：`IMG_4778.jpg`。メンバーの集合写真。

現在はすごろく単体の写真を除いた3枚を、下記のスクロール構成に掲載し、縦横比を保って表示する。すべてWebPへ縮小しメタデータを除去する。以前の代替活動写真と「当日の写真ではありません」の注記は差し替え済み。

### 企業価値評価の写真

`finance-valuation.webp` は、2026-12-11にユーザーが指定した `IMG_9943.jpg`。トップ・活動紹介・ファイナンス詳細の「現在の活動／企業価値評価」で共通利用する。WebPへ縮小してメタデータを除去し、元の写真の構図を保つ。部門全体の紹介写真は変更しない。

### トップの人物・見出し（2026-12-11）

人物写真の表示幅とステージの高さを広げ、3行の見出しもPC・スマートフォンで拡大する。各行は600msで登場し、開始を0ms・700ms・1400msとずらして1行ずつ表示する。表示済みの行は残る。`prefers-reduced-motion: reduce` では3行とも最初から表示する。元の人物写真や本文は変更しない。

### 部門紹介写真の差し替え（2026-12-11）

- `finance-department.webp`：ユーザー指定の `IMG_6168.HEIC`。トップの部門一覧・ファイナンス詳細の部門紹介で使用する。「現在の活動／企業価値評価」は引き続き `finance-valuation.webp` を使用する。
- `ai-department.webp`：ユーザー指定の `IMG_6099.HEIC`。トップ・活動紹介・AI・データ詳細で共有する部門写真として使用する。

どちらも1600×1200のWebPへ変換し、EXIFを除去。表示位置を調整して参加者が写る構図にする。撮影日を推定した説明は加えない。

### 冒頭の2画面構成（2026-12-11）

1画面目は既存の人物・3行見出しを維持。2画面目は「その熱量が、次の挑戦を動かす。」と、ユーザー指定の `IMG_9432.JPG` から作成した人物の透過素材 `member-challenger.webp` を使用。本文はサークルの姿勢を伝える新規コピーで、個人の役職・実績・発言を断定しない。

`HeroSequence` は1画面目をCSSのstickyで留め、その上へ2画面目が重なる。ResizeObserverで1画面目の高さを測り、小画面・拡大表示でも下端まで読んでから留める。スクロール位置・ホイール・タッチ操作を上書きせず、キーボードと逆スクロールも利用できる。JavaScript無効・ResizeObserver非対応・動きを減らす設定では通常の縦並びになる。後続の紹介文や活動へそのまま進める。

人物素材は組み込みimagegenで背景を透過化し、アルファを維持してWebPへ変換。表示時のみCSSでモノクロにする。指示：黒いシャツとパンツでマイクを持つ人物のみを髪から靴まで切り抜き、顔・髪・表情・体型・姿勢・手・マイク・服・写真の質感を維持。教室・スクリーン・文字・家具・床・影を除去し、実際の透明背景にする。新しい物や文字、美化を加えない。

### 「みんなで学ぶ。話してみる。」の写真（2026-12-11）

ユーザー指定の `IMG_0147.jpeg` を大きい写真 `learning-together.webp`、`IMG_0148.jpeg` を小さい写真 `learning-dialogue.webp` として掲載。元の画素数を拡大せずWebPへ変換し、EXIFを除去する。他の場所で使用する `study-session.webp` と `programming-session.webp` は維持する。

### マーケティング分析・CFAの写真（2026-12-11）

- `marketing-analysis.webp`：ユーザー指定の `IMG_0145.jpeg`。トップと活動紹介のマーケティング分析コンテストに使用。元写真の顔のマスキングを保持する。
- `cfa-challenge.webp`：ユーザー指定の `IMG_0152.jpeg`。トップ、活動紹介、ファイナンス詳細のCFA紹介に使用する。

WebPへ変換してEXIFを除去し、縦横比と写真全体を保って表示する。本文・大会実績・記事掲載日は変更せず、写真の撮影年は断定しない。

### コンテスト紹介の横スクロール

トップの活動の記録は、マーケティング分析、過去のCFA日本大会優勝、2026年のCFA、日経STOCKリーグ、講演会の5枚を横スクロールで紹介する。2026年の写真はユーザー指定の `IMG_4779.jpg` を `cfa-2026.webp` として追加。参加年はユーザーの確認によるもので、順位・受賞内容は追加しない。STOCKリーグは財務三表の概念図、講演会はDATA SCIENCEの文字を中心としたパネルで紹介する。いずれも当日の写真として代替写真を掲載しない。

スクロールスナップ、スワイプ、左右ボタン、矢印・Home・Endキーに対応。自動再生は行わず、縦スクロールを横移動へ変換しない。JavaScript無効時も横スクロールとリンクを利用できる。動きを減らす設定ではボタンによる移動を即時にする。詳細ページの本文・出典リンクを維持し、2026年CFAの項目を別に設ける。

### 冒頭の学び合う4人（2026-12-12）

1画面目のマイクを持つ人物と右上の枠付き写真を取り除き、ユーザー指定の IMG_0148.jpeg から作った透過素材 learning-group.webp に差し替え。ユーザーの訂正に従って元写真の一番左のチェック柄の人物のみを外し、右側の4人を残す。見出しの3行と順番に登場する演出、3つの説明を維持。横長の人物が小さくならないよう、見出しの下に横幅を広く使って配置する。2画面目と活動紹介の元写真は維持する。

組み込み imagegen の編集モードを使用。透明背景を維持して WebP に変換し、表示時のみモノクロにする。最終編集プロンプト：

> Use case: precise-object-edit. Edit target: supplied transparent cutout of five classroom participants. Remove ONLY the far-left seated person wearing glasses and a brown plaid shirt, including their entire hand. Keep all the other FOUR people: the light-shirt seated person, the person raising a hand to write, and BOTH standing observers on the right. Preserve those four people's identities, faces, hair, clothing, exact poses, photographic texture, colors and relative sizes. Keep genuine transparent alpha everywhere around and between the people. No new anatomy, no furniture, no background, no extra objects, no text. Fit the remaining four-person group in a landscape canvas with minimal transparent outer margins. Do not remove the rightmost person.

### 学び方の小さい写真（2026-12-12）

「みんなで学ぶ。話してみる。」の2枚目をユーザー指定の IMG_9410.HEIC に変更。campus-exchange.webp（1600×1200）として保存し、EXIFを除去。角丸・配置・本文は維持する。冒頭の4人の切り抜きは変更しない。

### 地域活動のスクロール写真（2026-12-12）

トップと活動紹介の「立命の家」「草津市キャンパスツアー」は、赤紫のパネルの中央に大きな白い見出し・本文を置き、背後に角丸の写真を3枚ずつ配置する。立命の家は提供順に `LINE_ALBUM_立命の家 2026年度_260807_28.jpg`（community.webp）、`_6.jpg`（community-workshop.webp）、`_24.jpg`（community-chalkboard.webp）。草津は IMG_4775.png、IMG_4777.jpg、IMG_4778.jpg を既存の対応WebPで使用する。元写真の縦横比を保ち、WebPはEXIFを含めない。

通常の縦スクロールに連動し、写真だけが本文に対して下から上へ速度を変えて移動する。ホイール・タッチを奪わず、画面内にあるパネルだけをrequestAnimationFrameで更新する。逆スクロールも追従し、イベントとobserverはアンマウント時に解除。JavaScript無効時と動きを減らす設定では静止した写真と本文を表示する。PC・モバイルとも文字が前面となり、本文の背後に淡い暗幕を敷く。既存の開催報告・出典リンク・日付を保持し、2026年度の立命の家の写真と2025年度の本文を注記で区別する。

写真同士が重ならないよう左右の配置範囲を分け、PC・モバイルの各スクロール位置で間隔を検証する。文字と写真の重なりは維持する。

### PCの画面内に収めるレイアウト（2026-12-12）

PCでは冒頭を文字と人物の2列にし、1枚目・2枚目をそれぞれ画面の高さに合わせる。見出しは幅だけでなく高さにも合わせて縮小する。現在の活動と各部門は写真・説明を横並びにし、1つの紹介を1画面で読みやすい密度にする。学び方の写真・説明、横スクロールの各カード、地域活動もPC用の余白・文字・写真サイズに調整。内容を固定高で切り捨てず、低い画面や拡大表示では通常の縦スクロールで全文を読める。モバイルは縦積みを維持する。

### 藍色の配色（2026-12-12）

ユーザーの追加指定により、公開サイトの主色を赤紫から藍色 #165e83 に変更。濃色は #103f5a、本文は #173247、淡い背景は #eaf1f6、ページ背景は #f7fafc。トップ・地域活動・ボタン・部門図・フッター・罫線・写真上の暗幕まで青系に統一する。写真自体の色と会員画面の配色は変更しない。上記の赤紫の記述は変更前の履歴。
