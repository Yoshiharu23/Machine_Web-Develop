# Machine_Web-Develop

マシンエコノミクスのサークルWebアプリです。会員向けに資料・活動情報・メンバー情報をまとめ、外部向けにサークルや部門の活動を紹介します。

**更新日：2026-10-05。B10の出席・活動管理を共有検証環境へ反映し、Yoshiharu23の運用Write権限と検証用活動を設定しました。Drive実接続はvetagevleが担当し、管理者への確認待ちです。**

## 開発体制

| 担当 | 役割 |
| --- | --- |
| Yoshiharu23 | 開発・技術責任者。実装、レビュー、マージ、リリース、インフラ権限管理 |
| vetagevle | 開発者。B07のDrive連携、検証、PR作成、レビュー |
| GOAT-masa | 開発者。担当Issueの実装、検証、PR作成、レビュー。初回担当は調整中 |
| 運用担当者 | 検証環境：Yoshiharu23（3部門のアプリ内Writeを設定済み）。本番：アプリ開発部門長（氏名未定）。本番の本人・範囲と運用責任者は[G01 / #21](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/21)で確定 |

各開発者は`main`から`feature/<作業内容>`を作り、Issueごとに主担当を決めます。原則として作成者以外の開発者1名がPRをレビューし、CI成功後にYoshiharu23がマージします。開発権限とアプリの運用権限は別です。[権限方針](docs/access-control.md)・[開発手順](CONTRIBUTING.md)を参照してください。

vetagevle・GOAT-masaのリポジトリWrite権限は確認済みです。Projects権限・初回セットアップ・最初の担当Issueの確認は[#40](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/40)で追跡します。

## 実装状況

この表は更新日時点の概要です。ステータス・優先度・期限の正本は[GitHub Projects](https://github.com/users/Yoshiharu23/projects/2)、作業内容・完了条件は[Issues](https://github.com/Yoshiharu23/Machine_Web-Develop/issues)です。到達目標は[Milestones](docs/milestones.md)で管理します。

| 領域 | 現在の状態 |
| --- | --- |
| B01・B03・B21：開発基盤 | Next.js、各自のローカルSupabase、架空データ、GitHub Actions CIを導入済み |
| B04：認証・認可 | 招待制ログイン、再設定、ログアウト、会員資格・所属・運用役割に基づく認可とRLSを実装済み |
| B05：共通画面 | 公開入口、会員ホーム、3部門、権限に応じた運用管理の導線を実装済み |
| B06：資料データ | メタデータ・分類・閲覧ACL・入力制約・論理削除と切り戻し検証を実装済み |
| [B07 / #7](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/7)：資料更新 | 担当資料の登録・編集・非表示・復元、監査・同時更新対策を実装。新規資料は接続確認待ち。Drive接続は保留 |
| [B08 / #8](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/8)：資料ライブラリ | 部門・年度・カテゴリ・タグ・日本語検索、並び替え、ページ分割、詳細、資料を開く際の再認可を追加。Drive実環境の閲覧確認は接続後 |
| [B15-01 / #51](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/51)：公開紹介 | トップ・理念・3部門詳細・活動と実績・問い合わせを刷新。本文を大きくした研究ノート風の紹介に更新。現在の活動日・場所・テーマ、大学・草津市の公式記事を掲載し、Instagramのサークルアイコンを使用。原稿の根拠は[公開コンテンツ](docs/public-content.md) |
| [B10 / #10](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/10)：活動・出席 | 活動ごとの出席ボタン、重複防止、時間・所属・資格の検査、運用者の活動登録・編集・中止と出席者一覧を追加。参加予定は設けない。[操作・配置手順](docs/attendance.md)。2026-10-05に共有DBへ適用・アプリ配置済み |
| B09などの後続課題 | 既存資料の移行、会員管理、予定連携、出席の集計・訂正など |
| [B14-01 / #56](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/56)：ユーザーネーム設定 | マイページから本人の表示名を変更可能。ヘッダーへ反映し、再ログイン後も保持。B14のその他のプロフィール機能は後続課題 |
| [B14-02 / #64](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/64)：大学・学籍情報 | マイページで任意の基本情報を編集し、登録済みの所属部門を表示。本人のみ閲覧・編集可能。共有検証への反映はマージ後 |
| 問い合わせ | 「窓口準備中」。具体的な方式・連絡先は[#37](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/37)で決定 |
| 共有検証・本番環境 | [共有検証アプリ](https://machine-web-staging.onrender.com)をRender Freeに配置済み。Supabase Freeの検証DBへ接続。所有者のログインとBrevo経由の試験メール配達を確認済み。他開発者の本人照合・会員設定・受け入れは[#58](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/58)で継続中。メール設定は[共有検証環境](docs/staging-environment.md)を参照。本番は未構築。所有者・費用は[G03 / #23](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/23)、環境整備は[B24 / #29](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/29)で管理 |

DriveはサークルのGoogle Workspace共有ドライブを使う方針です。管理者への問い合わせが必要なため接続を後回しにしており、実際の接続・アップロード・共有権限の検証は未完了です。

## 共有検証アプリの操作

活動の検証は[活動・出席](https://machine-web-staging.onrender.com/app/events)から行います。Yoshiharu23は「運用管理」→「活動管理」で3部門の活動を更新できます。検証用の未来3件・過去3件と、登録時に6時間の受付時間を設けた出席確認用1件を用意しました。時間の経過で受付中の活動も過去へ移るため、再検証時は日時を編集するか新しい活動を作ってください。詳細は[検証用活動](docs/attendance.md#共有検証環境で試す)を参照してください。

## マイページの設定

ログイン後、ナビゲーションの「マイページ」またはヘッダーの自分の名前から設定画面（`/app/me`）を開きます。「ユーザーネーム（表示名）」へ日本語やニックネームを1〜80文字で入力し、「ユーザーネームを保存」を押してください。前後の空白は取り除かれます。ログインには引き続きメールアドレスを使います。2026-10-03に共有検証アプリへ反映済みです。

B14-02では同じマイページに「基本情報」を追加しました。所属大学・学部／研究科・学科／専攻・学年を任意で保存でき、空欄で保存すると消去できます。登録済みの所属部門も表示し、変更は運用担当者へ依頼します。基本情報は本人だけが閲覧・編集します。共有検証への反映はマージ後のDB適用・再配置が必要です。[基本情報の仕様と手順](docs/profile.md)を参照してください。

## 技術構成

- TypeScript / Next.js（App Router）/ React
- Supabase（PostgreSQL・Auth・RLS）
- CSS Modules、Playwright、GitHub Actions
- Node.js 24系・npm 11系。依存バージョンは`package.json`と`package-lock.json`で固定

採用理由は[技術選定](docs/technology.md)、環境の詳細は[開発環境と検証](docs/development.md)を参照してください。

## 初回セットアップ

各開発者が自分のPCにリポジトリをcloneし、そのルートで実行します。先に `node --version` が `v24.x`、`npm --version` が `11.x` であることを確認してください。`.node-version`を置くだけではNode.jsは自動で切り替わりません。
```bash
git clone https://github.com/Yoshiharu23/Machine_Web-Develop.git
cd Machine_Web-Develop
git switch main
git pull --ff-only origin main
```

会員機能の開発にはDocker互換環境が必要です。Docker Desktopを使う場合はアプリを起動して `docker info` が成功することを確認します。Colimaを使う場合は、[導入手順](docs/supabase-development.md#初回セットアップ)の準備後、**同じターミナル**で次を実行します。このMacは `machine-web` プロファイルを使用しています。

```bash
# 停止中の場合に起動する
colima start --profile machine-web --activate=false --cpus 2 --memory 4 --disk 30 --vm-type vz
# 新しいターミナルでは毎回設定する
export DOCKER_HOST="unix://$HOME/.colima/machine-web/docker.sock"
docker info
```

Dockerの確認が成功してから、リポジトリのルートで実行します。途中でエラーが出た場合はそこで止まり、原因を解消してから次へ進んでください。

```bash
npm ci
npm run db:start
npm run db:reset
npm run db:env
npm run dev
```

`http://localhost:3000`でアプリを開きます。`db:reset`は自分のローカルDBを削除・再作成するため、初回以外は必要な手元データを保全してください。`db:env`はローカル接続用の`.env.local`を生成します。架空アカウントとパスワードの確認方法は[DB開発手順](docs/supabase-development.md)に記載しています。

公開ページだけを確認する場合は、`npm ci` → `npm run dev`で起動できます。ログインと会員機能にはDBが必要です。

## 2回目以降の起動

Node.js 24系へ切り替え、Dockerを起動します。Colimaを使う場合は上記の `DOCKER_HOST` を新しいターミナルでも設定します。その後、リポジトリのルートで実行します。

```bash
npm run db:start
npm run dev
```

`Ready` と `Local: http://localhost:3000` が表示されたら、[http://localhost:3000](http://localhost:3000)を開きます。`npm run dev`を動かすターミナルは開いたままにしてください。`Ctrl+C`やターミナル終了でサーバーは停止します。通常の再起動に `db:reset` は不要です。

- **HTTPSで開けない**：現在はHTTPで起動します。`https://localhost:3000`ではなく `http://localhost:3000`を使用します。
- **Dockerへ接続できない**：Colima利用時は `DOCKER_HOST` を設定した同じターミナルで `docker info` を確認します。`/var/run/docker.sock` が見つからない場合は接続先が異なります。
- **3000番ポートに接続できない**：`npm run dev`の起動ログを確認します。別ポートが表示された場合は3000番を使っているプロセスを調べ、このアプリは認証の戻り先に合わせて3000番で起動します。

## 複数人でのDB開発

各自のローカルDBで開発し、構造の変更を`supabase/migrations/`、架空データの投入手順をseedで共有します。適用済みSQLを書き換えず、新しいマイグレーションを追加します。同じテーブル・RLSを変更する場合はIssueで分担とマージ順を決めます。

DBのデータファイル、`.env.local`、管理用キー、テスト用パスワードは共有・コミットしません。同じPCの複数worktreeはDBを自動で分離しないため、現行設定では初期化やDBテストを同時実行しません。共有の検証環境を用意した後の操作確認と、DBを初期化する自動テストは分けます。詳細は[複数人でのDB開発](docs/supabase-development.md#複数人でのdb開発)を参照してください。

## 検証

ローカルSupabaseの起動と`db:env`の生成後に実行します。

```bash
npm run check:docs
npm run typecheck
npm run lint
npm run build
npm run test:install
npm run test:ci
npm run db:test
npm run db:test:rollback
npm run test:auth
```

`test:auth`は架空アカウントの権限変更やコンテナの停止を伴うため、自分のローカル環境またはCI用の使い捨て環境で実行します。テスト間の競合を避け、順番に実行してください。GitHub Actionsでも文書・型・lint・ビルド・画面・Auth・RLS・DB制約を確認します。[CIの詳細](docs/ci.md)を参照してください。

## 資料案内

| 文書 | 内容 |
| --- | --- |
| [開発環境と検証](docs/development.md) | 初回起動、設定例、テスト、本番ビルド、コード配置 |
| [開発用Supabase](docs/supabase-development.md) | Docker、DB初期化、架空ユーザー、Auth・DB接続、リセット・停止 |
| [公開コンテンツ](docs/public-content.md) | 紹介ページの構成、PDF・大学記事の出典、現在の人数・3部門、更新時の注意 |
| [共通画面・デザイン](docs/ui.md) | ページ構成、権限に応じた導線、状態表示、色・余白・共通部品 |
| [資料ライブラリ](docs/material-library.md) | 複合検索、件数・ページ分割、資料の閲覧、プレビューの制限、キャッシュと権限 |
| [資料管理（Drive接続前）](docs/material-management.md) | 操作画面、担当・閲覧権限、確認待ち、監査、再試行、残るDrive対応 |
| [資料メタデータ・分類](docs/material-metadata.md) | DB定義、分類と権限の分離、入力制約、論理削除、切り戻し検証 |
| [認証・認可の実装と検証](docs/authentication.md) | 招待・再設定、RLS、開発者専用の権限付与・回収、テスト |
| [運用権限・開発権限](docs/access-control.md) | 3名開発と複数名運用の役割・操作範囲 |
| [Issue・Projects管理](docs/project-management.md) | ステータス、期限、担当、完了の判断 |
| [マイルストーン](docs/milestones.md) | M0〜M5の到達目標と対象Issue |
| [CI](docs/ci.md) | GitHub Actionsの検証内容と実行方法 |
| [技術選定](docs/technology.md) | 採用構成、選定理由、構成案、学習順序 |
| [プロジェクト計画](docs/project-plan.md) | 目的、初期提供範囲、段階的な開発、担当の記録 |
| [機能・画面・権限](docs/requirements.md) | 公開／会員向け画面、資料ライブラリ、予定・出席、データの整理 |
| [開発バックログ](docs/backlog.md) | Issueとマイルストーンの索引 |
| [計画の最終点検](docs/plan-audit.md) | 要件とIssueの対応、不足分の補完、残る確認事項 |
| [決定事項・確認事項](docs/decisions.md) | 方針変更、議事録の参照ページ、未解決の判断事項 |
| [共同開発の進め方](CONTRIBUTING.md) | ブランチ、レビュー、完了の判断 |

## 計画の出典

計画は「アプリ開発議事録 (1).pdf」（2025-12-06〜2026-04-12、全40ページ）を参考に整理しました。議事録にある実装済み報告と初回確認時のリポジトリ内容が異なっていたため、ユーザーの希望によりTypeScriptで新規開発しています。過去の記録と現在の決定は[決定事項・確認事項](docs/decisions.md)で区別しています。

共有検証の構成・配置手順は[共有検証環境](docs/staging-environment.md)、子課題の命名は[Issue命名規則](docs/project-management.md#子課題の命名規則)を参照してください。
