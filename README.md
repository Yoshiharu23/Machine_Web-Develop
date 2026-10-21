# Machine_Web-Develop

マシンエコノミクスのサークルWebアプリです。会員向けに資料・活動情報・メンバー情報をまとめ、外部向けにサークルや部門の活動を紹介します。

**更新日：2026-10-15。mainにマージ済みの実装を基準に、Drive連携、会員内プロフィール、Slack問い合わせ、講義ノート生成の説明を更新しました。**

## 開発体制

| 担当 | 役割 |
| --- | --- |
| Yoshiharu23 | 開発・技術責任者。実装、レビュー、マージ、リリース、インフラ権限管理 |
| vetagevle | 開発者。B07のDrive連携、検証、PR作成、レビュー |
| GOAT-masa | 開発者。担当Issueの実装、検証、PR作成、レビュー |
| 運用担当者 | 検証環境：Yoshiharu23（3部門のアプリ内Writeを設定済み）。本番：アプリ開発部門長（氏名未定）。本番の本人・範囲と運用責任者は[G01 / #21](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/21)で確定 |

各開発者は`main`から`feature/<作業内容>`を作り、Issueごとに主担当を決めます。正式なレビュー承認・マージはYoshiharu23・vetagevleの2名が担当し、作成者本人は承認しません。自動CIは一時停止し、[ローカル検証の結果](docs/local-verification.md)を確認してからマージします。他の開発者のWrite権限は維持します。開発権限とアプリの運用権限は別です。[権限方針](docs/access-control.md)・[開発手順](CONTRIBUTING.md)を参照してください。

vetagevle・GOAT-masaのリポジトリWrite権限は確認済みです。Projects権限・初回セットアップ・最初の担当Issueの確認は[#40](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/40)で追跡します。

## 実装状況

この表はmainの実装状況です。共有検証環境で使うには、該当機能のDBマイグレーション・環境変数・アプリの反映が必要です。このREADME更新では、共有環境への適用状況や実サービスとの疎通は再検証していません。ステータス・優先度・期限の正本は[GitHub Projects](https://github.com/users/Yoshiharu23/projects/2)、作業内容・完了条件は[Issues](https://github.com/Yoshiharu23/Machine_Web-Develop/issues)です。到達目標は[Milestones](docs/milestones.md)で管理します。

| 領域 | 現在の状態 |
| --- | --- |
| B01・B03・B21：開発基盤 | Next.js、各自のローカルSupabase、架空データ、GitHub Actions CIを導入済み。自動実行は一時停止し、ローカル検証で運用 |
| B04：認証・認可 | 招待制ログイン、再設定、ログアウト、会員資格・所属・運用役割に基づく認可とRLSを実装済み |
| B05：共通画面 | 公開入口、会員ホーム、3部門、権限に応じた運用管理の導線を実装済み |
| B06：資料データ | メタデータ・分類・閲覧ACL・入力制約・論理削除と切り戻し検証を実装済み |
| [B07 / #7](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/7)：資料更新 | 資料の登録・編集・非表示・復元に加え、Google OAuth接続、対象フォルダ配下のメタデータ同期、Supabaseキャッシュ検索を実装。[Drive連携の範囲・残課題](docs/b07-drive-search-plan.md)を参照。本文抽出・AI検索は別課題 |
| [B08 / #8](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/8)：資料ライブラリ | 登録資料の部門・年度・カテゴリ・タグ・日本語検索、並び替え、ページ分割、詳細、資料を開く際の再認可を実装。Drive同期資料はファイル名・形式で検索し、本文はDrive側で閲覧 |
| [B15-01 / #51](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/51)：公開紹介 | トップ・理念・3部門詳細・活動と実績・問い合わせを刷新。本文を大きくした研究ノート風の紹介に更新。現在の活動日・場所・テーマ、大学・草津市の公式記事を掲載し、Instagramのサークルアイコンを使用。原稿の根拠は[公開コンテンツ](docs/public-content.md) |
| [B10 / #10](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/10)：活動・出席 | 活動ごとの出席ボタン、重複防止、時間・所属・資格の検査、運用者の活動登録・編集・中止と出席者一覧を追加。参加予定は設けない。[操作・配置手順](docs/attendance.md)。2026-10-05に初回の共有DB適用・アプリ配置を実施 |
| [B12 / #12](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/12)：活動予定 | 公開範囲・公開予定一覧・会員ホームの次の活動・同時編集の競合検査・操作履歴を追加。[操作・配置手順](docs/activity-scheduling.md) |
| [B19-01 / #83](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/83)：出席訂正 | 終了前の本人取消、終了後の運用者による理由付き訂正、変更履歴。[操作・DB適用手順](docs/attendance-corrections.md) |
| [B14-01 / #56](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/56)：ユーザーネーム設定 | マイページから本人の表示名を変更可能。ヘッダーへ反映し、再ログイン後も保持 |
| [B14-02 / #64](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/64)：大学・学籍情報 | マイページで任意の基本情報を編集し、登録済みの所属部門を表示。元データは本人限定 |
| [B14 / #14](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/14)：会員内プロフィール | 明示的な掲載同意・項目別共有、一覧検索・写真・撤回・削除・操作履歴を[PR #89](https://github.com/Yoshiharu23/Machine_Web-Develop/pull/89)でマージ済み。保持期間の確定はB23 |
| 講義ノート生成 | [PR #92](https://github.com/Yoshiharu23/Machine_Web-Develop/pull/92)で追加。Geminiによる音声の文字起こし、PDFと文字起こしからのMarkdown生成・ダウンロード。会員本人が画面でAPIキーを入力 |
| 問い合わせ | 専用Slackへの参加リンクと「Slackで問い合わせる」ボタンを表示し、担当者へのDMへ案内。サイトには担当者名を掲載しない。実アカウントでの受信・通知・返信確認は[#77](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/77)で管理 |
| 共有検証・本番環境 | [共有検証アプリ](https://machine-web-staging.onrender.com)をRender Freeに配置済み。Supabase Freeの検証DBへ接続。所有者のログインとBrevo経由の試験メール配達を確認済み。他開発者の本人照合・会員設定・受け入れは[#58](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/58)で継続中。メール設定は[共有検証環境](docs/staging-environment.md)を参照。本番は未構築。所有者・費用は[G03 / #23](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/23)、環境整備は[B24 / #29](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/29)で管理 |

DriveはサークルのGoogle Workspace共有ドライブを対象とします。通常の検索では同期済みメタデータを使い、更新時に再同期します。OAuthの長期運用、実資料での受け入れ、Drive側の閲覧権限とサイトの権限の照合は[Drive連携の残課題](docs/b07-drive-search-plan.md)を確認してください。

## 共有検証アプリの操作

活動の検証は[活動・出席](https://machine-web-staging.onrender.com/app/events)から行います。Yoshiharu23は「運用管理」→「活動管理」で3部門の活動を更新できます。検証用の未来3件・過去3件と、登録時に6時間の受付時間を設けた出席確認用1件を用意しました。時間の経過で受付中の活動も過去へ移るため、再検証時は日時を編集するか新しい活動を作ってください。詳細は[検証用活動](docs/attendance.md#共有検証環境で試す)を参照してください。

## 活動予定の登録・変更

活動の編集では変更理由を入力します。既存活動と新規登録の初期値は会員限定で、一般公開を選んだ活動のみ公開サイトの「活動と実績」→「公開の活動予定」に掲載します。同時編集の競合時は入力を控え、最新の内容を読み直してください。[活動予定の操作手順](docs/activity-scheduling.md)を参照してください。

## 活動場所の登録・変更

B13は2026-10-06の方針変更により、活動管理の「場所」欄で管理します。運用担当者が「運用管理」→「活動管理」から対象活動を開き、建物名・教室名などを200文字以内で入力して保存します。場所は会員の「活動・出席」と活動管理一覧に表示し、未入力なら「未定」とします。場所が変わった場合も同じ活動を編集します。

施設予約が必要な場合はアプリ外で行います。予約システムや活動場所のSlack自動通知は追加しません。既存の運用権限・会員の閲覧範囲を引き継ぎます。B13の場所欄の変更自体には追加のDB更新はありません。[活動場所の運用手順](docs/attendance.md#活動場所の管理b13)を参照してください。

## マイページの設定

ログイン後、ナビゲーションの「マイページ」またはヘッダーの自分の名前から設定画面（`/app/me`）を開きます。「ユーザーネーム（表示名）」へ日本語やニックネームを1〜80文字で入力し、「ユーザーネームを保存」を押してください。前後の空白は取り除かれます。ログインには引き続きメールアドレスを使います。2026-10-03に共有検証アプリへ反映済みです。

B14-02では同じマイページに「基本情報」を追加しました。所属大学・学部／研究科・学科／専攻・学年を任意で保存でき、空欄で保存すると消去できます。登録済みの所属部門も表示し、変更は運用担当者へ依頼します。初期状態では本人だけが閲覧・編集します。[基本情報の仕様と手順](docs/profile.md)を参照してください。

B14では「会員内プロフィール」で掲載への同意と共有項目を選び、自己紹介・任意の写真を設定できます。「会員プロフィール」（`/app/members`）から名前・共有された大学・部門・学年で検索できます。掲載の取消し、写真削除、プロフィール消去、操作履歴もマイページで確認できます。既存情報は自動共有しません。導入時には`20261011020747_member_directory.sql`のDB適用・サーバー専用キー設定・アプリ再配置が必要です。保持期間の最終決定はB23で扱います。[プロフィールの運用・配置手順](docs/profile.md)を参照してください。

## 講義ノートの作成

会員ログイン後に「講義ノート」（`/app/lecture-notes`）を開き、本人のGemini APIキーを入力します。音声から文字起こしを生成するか、既存の`.txt`を読み込み・貼り付けて内容を確認し、講義レジュメPDFと合わせてノートを生成します。音声・PDFは各25MB以下です。文字起こしは`.txt`、ノートはMarkdownでダウンロードできます。

処理時には、入力したAPIキーをアプリのサーバーへ送り、そのキーで音声・PDF・文字起こしをGemini APIへ送信します。現行実装ではキー・入力資料・生成結果をアプリのDBへ保存しません。必要な結果は画面からダウンロードしてください。

## 問い合わせの案内

公開サイトの問い合わせページから、初めての方は「専用Slackに参加」リンクで参加し、「Slackで問い合わせる」ボタンから担当者のプロフィールを開いてDMを送ります。サイト上で相談本文を受け付けるフォームは使いません。担当者の氏名はサイトへ掲載しませんが、Slack内ではSlack側のプロフィールが表示されます。

環境変数が未設定・無効の場合は「窓口準備中」を表示します。招待リンクの更新や受付停止は[Slack DMの設定・運用手順](docs/contact-slack-dm.md)、実アカウントでの確認は[#77](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/77)で管理します。

## 技術構成

- TypeScript / Next.js（App Router）/ React
- Supabase（PostgreSQL・Auth・RLS・非公開プロフィール写真用Storage）
- Google Drive API（OAuth・資料メタデータ同期）、Gemini API（講義ノート生成）
- Render（共有検証アプリ）、Brevo（Supabase Authの認証メール送信）、Slack（問い合わせDM）
- CSS Modules、Playwright、GitHub Actions
- Node.js 24系・npm 11系。依存バージョンは`package.json`と`package-lock.json`で固定

採用理由は[技術選定](docs/technology.md)、環境の詳細は[開発環境と検証](docs/development.md)を参照してください。

## 初回セットアップ

利用する環境に合わせて手順を選んでください。以下のColima・`brew`の操作はMac用です。

- [Windows：WSL 2＋Docker Desktop](#windowsでのセットアップ)
- Mac：このまま以下へ進む

各開発者が自分のPCにリポジトリをcloneし、そのルート（`package.json`と`README.md`があるフォルダー）で実行します。先に `node --version` が `v24.x`、`npm --version` が `11.x` であることを確認してください。`.node-version`を置くだけではNode.jsは自動で切り替わりません。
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

`http://localhost:3000`でアプリを開きます。`db:reset`は自分のローカルDBを削除・再作成するため、初回以外は必要な手元データを保全してください。`db:env`はローカル接続用の`.env.local`を生成します。プロフィール写真・Driveキャッシュ用のサーバー専用キーも含むため、共有・コミットしないでください。設定を再生成した場合はNext.jsを再起動します。架空アカウントとパスワードの確認方法は[DB開発手順](docs/supabase-development.md)に記載しています。

公開ページだけを確認する場合は、`npm ci` → `npm run dev`で起動できます。ログインと会員機能にはDBが必要です。

## Windowsでのセットアップ

Windows 11で、**WSL 2のUbuntu 24.04＋Docker Desktop**を使う手順です。WSLはWindows内でLinuxを動かす仕組みです。現行のDBスクリプトに合わせ、Node.js・Git・npmコマンドはUbuntu側で実行します。WindowsネイティブのPowerShell／Git Bashでの開発手順とは分けています。

この手順は公式資料とリポジトリの実装を照合して記載しています。Windows実機での実行は未確認です。本人PCでの起動・テスト結果は[#40](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/40)／[#49](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/49)へ記録してください。

### 1. WSL 2とUbuntuを用意する（PowerShell）

初めてWSLを使う場合は、Windowsの「ターミナル」または「PowerShell」を**管理者として実行**し、次を実行してPCを再起動します。既にUbuntuがある場合は新規インストールを省き、その名前を以降のコマンドで使ってください。

```powershell
wsl --install -d Ubuntu-24.04
```

再起動後、PowerShellで確認します。

```powershell
wsl --update
wsl --version
wsl --list --verbose
```

Ubuntuの行の`VERSION`が`2`なら準備できています。`1`なら`wsl --set-version Ubuntu-24.04 2`で切り替えます。Ubuntuを初めて開いた際にLinux用のユーザー名・パスワードを設定してください。GitHubやアプリのログイン情報とは別です。詳しくは[MicrosoftのWSL導入手順](https://learn.microsoft.com/ja-jp/windows/wsl/install)を参照してください。

### 2. Docker DesktopをUbuntuと連携する（Windowsの画面）

[Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)の動作要件を確認してインストールし、起動します。

1. Settings → Generalで「Use the WSL 2 based engine」を有効にします。環境によっては既定で有効で、項目が表示されません。
2. Settings → Resources → WSL Integrationで、使用するUbuntu（例：Ubuntu-24.04）を有効にして適用します。
3. Docker Desktopが起動済みになるまで待ちます。WSL Integrationが表示されない場合は、DockerがLinux containersモードになっているか確認します。

Ubuntu内へ別のDocker Engineを重ねてインストールする必要はありません。[Docker公式のWSL連携手順](https://docs.docker.com/desktop/features/wsl/)を参照してください。

### 3. UbuntuでNode.js 24・npm 11を用意する

ここからはWindows Terminalの**Ubuntuタブ**で実行します。PowerShellから開く場合は次のコマンドを使います。

```powershell
wsl -d Ubuntu-24.04
```

Ubuntuで必要なツールを用意し、[nvmの公式手順](https://github.com/nvm-sh/nvm#installing-and-updating)でNode.jsを導入します。下記のcurl行はnvmの公式インストーラーを取得して実行します。

```bash
sudo apt-get update
sudo apt-get install -y git curl ca-certificates
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.8/install.sh | bash
source ~/.bashrc
nvm install 24
nvm alias default 24
nvm use 24
node --version
npm --version
node -p "process.platform"
docker info
```

順に`v24.x`、`11.x`、`linux`であることと、`docker info`が接続エラーなく終了することを確認します。npmだけ11系でない場合は、Ubuntu側のNode.js 24を使っていることを確認してから`npm install -g npm@11`を実行します。Node.jsの対象バージョンは[.node-version](.node-version)と[公式ダウンロード](https://nodejs.org/en/download)を参照してください。

### 4. GitHubへログインしてリポジトリを取得する（Ubuntu）

GitHub CLIは[公式のUbuntu向け配布元](https://github.com/cli/cli/blob/trunk/docs/install_linux.md)から導入します。Ubuntu標準の古いパッケージを避けるため、先に公式配布元を登録します。以下もUbuntuで1行ずつ実行してください。

```bash
sudo mkdir -p -m 755 /etc/apt/keyrings
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /tmp/githubcli-archive-keyring.gpg
sudo install -m 644 /tmp/githubcli-archive-keyring.gpg /etc/apt/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt-get update
sudo apt-get install -y gh
gh --version
```

リポジトリへのアクセス権がある**自分のGitHubアカウント**でログインします。招待されている場合は先にGitHub上で承認してください。

```bash
gh auth login --hostname github.com --git-protocol https --web
gh auth setup-git
mkdir -p ~/projects
cd ~/projects
git clone https://github.com/Yoshiharu23/Machine_Web-Develop.git
cd Machine_Web-Develop
git switch main
git pull --ff-only origin main
pwd
ls package.json
```

ブラウザーが自動で開かない場合は、`gh auth login`に表示されたURLをWindowsのブラウザーで開き、表示されたコードを入力します。[GitHub CLIの認証手順](https://cli.github.com/manual/gh_auth_login)。認証コードやトークンをチャット・Issueへ貼らないでください。

**リポジトリのルート**とは、`package.json`と`README.md`がある最上位のフォルダーです。この例では`/home/自分のLinuxユーザー名/projects/Machine_Web-Develop`です。以降のnpmコマンドはここで実行します。既にUbuntu内へclone済みなら、そのフォルダーへ移動すれば十分です。

開発ファイルはUbuntu内の`~/projects`へ置きます。Windows側の`C:\`（Ubuntuでは`/mnt/c/`）やOneDrive上のコピー、Windowsで作った`node_modules`をこの作業に流用しないでください。[Microsoftのファイル配置ガイド](https://learn.microsoft.com/en-us/windows/wsl/filesystems)も参照してください。

### 5. ローカルDBとアプリを初回起動する（Ubuntu）

Docker Desktopを起動したまま、リポジトリのルートで**1行ずつ**実行します。エラーが出たら次の行へ進まず、下の対処表を確認してください。初回の`db:start`はDockerイメージの取得に時間がかかります。

```bash
npm ci
npm run db:start
npm run db:reset
npm run db:env
npm run db:test
npm run dev
```

`db:reset`は**自分のローカルDBを削除・再作成**して架空データを入れます。既に必要な手元データがある場合は、先に保全してください。`db:env`で`.env.local`を自動生成するため、共有検証環境のキーのコピーや、Supabaseクラウドのアカウント作成は不要です。CLIも`npm ci`で入り、グローバルインストールは不要です。[Supabaseのローカル開発](https://supabase.com/docs/guides/local-development)。

`db:test`が失敗0件で終了し、`npm run dev`に`Ready`が表示されたら、Windowsのブラウザーで[http://localhost:3000](http://localhost:3000)を開きます。ターミナルは開いたままにします。公開ページだけなら、Docker・DBの手順を省いて`npm ci` → `npm run dev`でも確認できます。

ログイン確認には`member@example.test`を使います。別のUbuntuタブを開き、リポジトリのルートで次を実行すると、そのPCで生成された架空アカウント用パスワードを確認できます。

```bash
cd ~/projects/Machine_Web-Develop
cat supabase/.temp/test-password
```

このパスワードは共有検証アプリ用とは別です。画面共有・Issue・Gitへ載せないでください。ほかの役割の架空アカウント、Studio・ローカルメール画面は[DB開発手順](docs/supabase-development.md#初期スキーマとデータ)を参照してください。

### 6. 2回目以降の起動・終了・テスト（Ubuntu）

WindowsでDocker Desktopを起動し、Ubuntuで次を実行します。通常の再起動では`db:reset`は使いません。

```bash
cd ~/projects/Machine_Web-Develop
nvm use 24
docker info
npm run db:start
npm run dev
```

アプリを終了するときは、そのターミナルで`Ctrl+C`を押します。DBも停止する場合は、続けて`npm run db:stop`を実行します。ローカルDBのデータは保持されます。WindowsではMac向けの`brew`・`colima`・Colima用`DOCKER_HOST`設定は使いません。

変更を検証する際は`npm run dev`を終了してから[検証コマンド](#検証)を順番に実行します。Ubuntuで初めてブラウザーテストを行う際は、通常の`npm run test:install`に代えて次を実行するとChromiumと必要なOSライブラリを用意できます。OSライブラリ導入時はsudoのパスワード入力を求められることがあります。

```bash
npx --no-install playwright install --with-deps chromium
```

### Windowsでよくあるつまずき

| 症状 | 確認・対処 |
| --- | --- |
| `wsl --install`が失敗する | Windows Update、PCの仮想化設定、[WSLの導入トラブル対応](https://learn.microsoft.com/ja-jp/windows/wsl/troubleshooting#installation-issues)を確認する |
| Ubuntuで`docker`が見つからない／接続できない | WindowsでDocker Desktopを起動し、使用中のUbuntuのWSL Integrationを有効にする。Mac用の`DOCKER_HOST`を設定していないか確認する |
| `nvm`が見つからない | Ubuntuタブを開き直すか`source ~/.bashrc`を実行する |
| `npm.ps1`の実行制限、`process.platform`が`win32`、パスが`/mnt/c/...` | 実行場所やNode.jsがWindows側になっている。Ubuntuタブで`nvm use 24`を実行し、`node -p "process.platform"`が`linux`であることを確認する。PowerShellの実行ポリシー変更は不要 |
| `package.json`がない／`ENOENT` | `cd ~/projects/Machine_Web-Develop`の後、`pwd`と`ls package.json`を確認する |
| `.env.local`を上書きできない | 手書きの既存ファイルは保護される。エディター等で別名に退避してから`npm run db:env`を再実行する |
| `db:start`でポート競合、メモリ・ディスク不足 | Docker Desktopと起動ログを確認する。他のローカルSupabaseと同じポートを同時使用しない。必要なデータを保全し、原因を直してから再実行する |
| `localhost:3000`が開かない／3001等になる | `Ready`と起動ログを確認する。3000を使用している自分の別サーバーを終了して再起動する。HTTPを使用し、認証のため3000で起動する |
| テスト会員でログインできない | ローカルの`http://localhost:3000/login`で、同じPCの`supabase/.temp/test-password`を使う。再seedするとパスワードが変わる |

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

DBのデータファイル、`.env.local`、管理用キー、テスト用パスワードは共有・コミットしません。同じPCの複数worktreeはDBを自動で分離しないため、現行設定では初期化やDBテストを同時実行しません。共有検証環境での操作確認と、DBを初期化する自動テストは分けます。詳細は[複数人でのDB開発](docs/supabase-development.md#複数人でのdb開発)を参照してください。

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

`test:auth`は架空アカウントの権限変更やコンテナの停止を伴うため、自分のローカル環境またはCI用の使い捨て環境で実行します。テスト間の競合を避け、順番に実行してください。現在は自動CIを一時停止しています。この一覧に加え、YAML構文・問い合わせ専用テスト・DB再構築などを含む[ローカル検証の全手順](docs/local-verification.md)を確認してください。[CIの停止・再開方法](docs/ci.md)も参照してください。

## 資料案内

| 文書 | 内容 |
| --- | --- |
| [開発環境と検証](docs/development.md) | 初回起動、設定例、テスト、本番ビルド、コード配置 |
| [Windows開発環境とテスト実行](docs/windows-setup.md) | PowerShell、Docker Desktop、ローカルSupabase、テストの構築手順 |
| [開発用Supabase](docs/supabase-development.md) | Docker、DB初期化、架空ユーザー、Auth・DB接続、リセット・停止 |
| [公開コンテンツ](docs/public-content.md) | 紹介ページの構成、PDF・大学記事の出典、現在の人数・3部門、更新時の注意 |
| [共通画面・デザイン](docs/ui.md) | ページ構成、権限に応じた導線、状態表示、色・余白・共通部品 |
| [資料ライブラリ](docs/material-library.md) | 複合検索、件数・ページ分割、資料の閲覧、プレビューの制限、キャッシュと権限 |
| [資料管理](docs/material-management.md) | 登録・編集・非表示・復元、担当・閲覧権限、監査、再試行 |
| [Drive連携・資料検索](docs/b07-drive-search-plan.md) | OAuth接続、メタデータ同期、キャッシュ検索、実環境での受け入れと残課題 |
| [マイページ・会員プロフィール](docs/profile.md) | 基本情報、共有同意、写真、撤回・削除、DB適用・運用手順 |
| [活動・出席](docs/attendance.md) | 活動登録、場所、出席ボタン、検証用活動 |
| [活動予定](docs/activity-scheduling.md) | 公開範囲、公開予定一覧、変更理由、同時編集への対応 |
| [出席訂正](docs/attendance-corrections.md) | 本人取消、運用者による理由付き訂正、履歴、DB適用 |
| [Slack問い合わせ](docs/contact-slack-dm.md) | 参加・DMへの案内、担当者名の非掲載、受付設定と確認 |
| [共有検証環境](docs/staging-environment.md) | Render・Supabase・認証メールの設定、DB更新とアプリ配置 |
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
