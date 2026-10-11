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
| [B07 / #7](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/7)：資料更新 | 担当資料の登録・編集・非表示・復元、監査・同時更新対策、AI検索用の架空本文取り込み・権限付き語句検索を実装。実Drive接続・embeddingは確認待ち |
| [B08 / #8](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/8)：資料ライブラリ | 部門・年度・カテゴリ・タグ・日本語検索、並び替え、ページ分割、詳細、資料を開く際の再認可を追加。Drive実環境の閲覧確認は接続後 |
| [B15-01 / #51](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/51)：公開紹介 | トップ・理念・3部門詳細・活動と実績・問い合わせを刷新。本文を大きくした研究ノート風の紹介に更新。現在の活動日・場所・テーマ、大学・草津市の公式記事を掲載し、Instagramのサークルアイコンを使用。原稿の根拠は[公開コンテンツ](docs/public-content.md) |
| [B10 / #10](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/10)：活動・出席 | 活動ごとの出席ボタン、重複防止、時間・所属・資格の検査、運用者の活動登録・編集・中止と出席者一覧を追加。参加予定は設けない。[操作・配置手順](docs/attendance.md)。2026-10-05に共有DBへ適用・アプリ配置済み |
| [B12 / #12](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/12)：活動予定 | 公開範囲・公開予定一覧・会員ホームの次の活動・同時編集の競合検査・操作履歴を追加。[操作・配置手順](docs/activity-scheduling.md)。共有検証への反映はPRマージ後 |
| [B19-01 / #83](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/83)：出席訂正 | 終了前の本人取消、終了後の運用者による理由付き訂正、変更履歴。[操作・DB適用手順](docs/attendance-corrections.md)。共有検証への反映はPRマージ後 |
| B09などの後続課題 | 既存資料の移行、会員管理、予定連携、出席の集計・訂正など |
| [B14-01 / #56](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/56)：ユーザーネーム設定 | マイページから本人の表示名を変更可能。ヘッダーへ反映し、再ログイン後も保持 |
| [B14-02 / #64](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/64)：大学・学籍情報 | マイページで任意の基本情報を編集し、登録済みの所属部門を表示。元データは本人限定 |
| [B14 / #14](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/14)：会員内プロフィール | 明示的な掲載同意・項目別共有、一覧検索・写真・撤回・削除・操作履歴。共有検証への反映はマージ後。保持期間の確定はB23 |
| 問い合わせ | 「窓口準備中」。具体的な方式・連絡先は[#37](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/37)で決定 |
| 共有検証・本番環境 | [共有検証アプリ](https://machine-web-staging.onrender.com)をRender Freeに配置済み。Supabase Freeの検証DBへ接続。所有者のログインとBrevo経由の試験メール配達を確認済み。他開発者の本人照合・会員設定・受け入れは[#58](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/58)で継続中。メール設定は[共有検証環境](docs/staging-environment.md)を参照。本番は未構築。所有者・費用は[G03 / #23](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/23)、環境整備は[B24 / #29](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/29)で管理 |

DriveはサークルのGoogle Workspace共有ドライブを使う方針です。管理者への問い合わせが必要なため接続を後回しにしており、実際の接続・アップロード・共有権限の検証は未完了です。

## 共有検証アプリの操作

活動の検証は[活動・出席](https://machine-web-staging.onrender.com/app/events)から行います。Yoshiharu23は「運用管理」→「活動管理」で3部門の活動を更新できます。検証用の未来3件・過去3件と、登録時に6時間の受付時間を設けた出席確認用1件を用意しました。時間の経過で受付中の活動も過去へ移るため、再検証時は日時を編集するか新しい活動を作ってください。詳細は[検証用活動](docs/attendance.md#共有検証環境で試す)を参照してください。

## 活動予定の登録・変更

活動の編集では変更理由を入力します。既存活動と新規登録の初期値は会員限定で、一般公開を選んだ活動のみ公開サイトの「活動と実績」→「公開の活動予定」に掲載します。同時編集の競合時は入力を控え、最新の内容を読み直してください。[活動予定の操作手順](docs/activity-scheduling.md)を参照してください。

## 活動場所の登録・変更

B13は2026-10-06の方針変更により、活動管理の「場所」欄で管理します。運用担当者が「運用管理」→「活動管理」から対象活動を開き、建物名・教室名などを200文字以内で入力して保存します。場所は会員の「活動・出席」と活動管理一覧に表示し、未入力なら「未定」とします。場所が変わった場合も同じ活動を編集します。

施設予約が必要な場合はアプリ外で行います。予約システムや活動場所のSlack自動通知は追加しません。既存の運用権限・会員の閲覧範囲を引き継ぎ、DB更新は不要です。今回の画面変更はPRマージ後のアプリ再配置で反映します。[活動場所の運用手順](docs/attendance.md#活動場所の管理b13)を参照してください。

## マイページの設定

ログイン後、ナビゲーションの「マイページ」またはヘッダーの自分の名前から設定画面（`/app/me`）を開きます。「ユーザーネーム（表示名）」へ日本語やニックネームを1〜80文字で入力し、「ユーザーネームを保存」を押してください。前後の空白は取り除かれます。ログインには引き続きメールアドレスを使います。2026-10-03に共有検証アプリへ反映済みです。

B14-02では同じマイページに「基本情報」を追加しました。所属大学・学部／研究科・学科／専攻・学年を任意で保存でき、空欄で保存すると消去できます。登録済みの所属部門も表示し、変更は運用担当者へ依頼します。初期状態では本人だけが閲覧・編集します。[基本情報の仕様と手順](docs/profile.md)を参照してください。

B14では「会員内プロフィール」で掲載への同意と共有項目を選び、自己紹介・任意の写真を設定できます。「会員プロフィール」（`/app/members`）から名前・共有された大学・部門・学年で検索できます。掲載の取消し、写真削除、プロフィール消去、操作履歴もマイページで確認できます。既存情報は自動共有しません。共有検証への反映にはマージ後のDB適用・サーバー専用キー設定・アプリ再配置が必要です。保持期間の最終決定はB23で扱います。[プロフィールの運用・配置手順](docs/profile.md)を参照してください。

## 技術構成

- TypeScript / Next.js（App Router）/ React
- Supabase（PostgreSQL・Auth・RLS）
- CSS Modules、Playwright、GitHub Actions
- Node.js 24系・npm 11系。依存バージョンは`package.json`と`package-lock.json`で固定

採用理由は[技術選定](docs/technology.md)、環境の詳細は[開発環境と検証](docs/development.md)を参照してください。

## 初回セットアップ

利用する環境に合わせて手順を選んでください。以下のColima・`brew`の操作はMac用です。

- [Windows：WSL 2＋Docker Desktop](#windowsでのセットアップ)
- [GitHub Codespaces：GitHub上の開発環境](#github-codespacesでのセットアップ)
- Mac：このまま以下へ進む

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

## GitHub Codespacesでのセットアップ

CodespacesはGitHub上で動く、自分専用のLinux開発環境です。Windows・Macとも利用でき、Node.jsとDockerはCodespace内で動かします。PCへのNode.js・Dockerの導入は不要です。ブラウザーで編集・公開ページのプレビュー・DBテストができ、**会員機能の手動確認には自分のPCのGitHub CLIも使います**。

この手順は公式資料と現行コードに基づく案内で、Codespaces上での実行は未確認です。新しいCodespaceを自動作成する設定（`.devcontainer`）は追加していません。[GitHubの既定の開発環境](https://docs.github.com/en/codespaces/setting-up-your-project-for-codespaces/adding-a-dev-container-configuration/introduction-to-dev-containers)を使用します。

### 1. 無料枠を確認してCodespaceを作る（GitHubの画面）

個人アカウントには月ごとの利用枠があり、計算時間とストレージが消費されます。無制限に無料ではありません。作成前に自分のGitHubの課金設定で残量と支出上限を確認し、無料枠を超える有料利用を有効にしないでください。枠を使い切ったら停止し、ローカル開発へ切り替えるか翌月まで待ちます。[GitHubの料金・利用枠](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)。

1. 自分のGitHubアカウントで[リポジトリ](https://github.com/Yoshiharu23/Machine_Web-Develop)を開く。招待がある場合は承認する。
2. ブランチを`main`にし、**Code → Codespaces → Create codespace on main**を選ぶ。課金先とマシン種類も確認する。
3. ブラウザー版VS Codeが開いたら、**Terminal → New Terminal**でBashターミナルを開く。

ここから手順4までは**Codespaces内のターミナル**で実行します。リポジトリは既に取得されているので、再度cloneしません。

```bash
cd /workspaces/Machine_Web-Develop
pwd
ls package.json
nvm install 24
nvm use 24
node --version
npm --version
node -p "process.platform"
npm ci
```

`v24.x`・`11.x`・`linux`を確認します。既定イメージにはnvm等のツールがありますが、内容は更新されます。`nvm`が見つからない場合は新しいBashターミナルで確認し、必要なら上のWindows手順3のnvm導入部分を使ってください。ファイルを変更する前には最新の`main`から`feature/<作業内容>`ブランチを作ります。[開発の進め方](CONTRIBUTING.md)。

### 2. 公開ページをブラウザーで見る（DB不要）

```bash
npm run build
npm run start -- --hostname 0.0.0.0 --port 3000
```

`Ready`の表示後、VS Code下部の**Ports**で`3000`を追加し、公開範囲を**Private**のまま「Open in Browser」を選びます。GitHubへの認証後、`https://...-3000.app.github.dev`形式のURLで公開ページを確認できます。[ポート転送の公式手順](https://docs.github.com/en/codespaces/developing-in-a-codespace/forwarding-ports-in-your-codespace)。

このURLは現在の認証の戻り先に含まれていません。会員情報の保存やパスワード再設定も含めて確認する場合は、手順3〜5へ進んでください。このプレビューはビルド済みの内容なので、編集を反映するには`Ctrl+C`で停止し、再度buildとstartを実行します。手順5の接続では`npm run dev`による開発中の自動反映も利用できます。

### 3. Codespace専用のDBを用意する

プレビューを`Ctrl+C`で止めてから、同じCodespaceのリポジトリのルートで1行ずつ実行します。

```bash
docker info
npm run db:start
npm run db:reset
npm run db:env
npm run db:test
```

`docker info`が成功することが前提です。Dockerへ接続できない場合は次へ進まず、Codespaceの構築ログとDockerの状態を確認してください。イメージ取得に時間がかかることがあります。メモリ・ディスク不足の場合も自動的に有料マシンへ変更せず、無料枠やローカル環境を確認します。

ここでいう「ローカルDB」は**Codespace内の自分専用のDB**です。共有検証環境のSupabaseへ接続する操作ではありません。`db:reset`はこのDBを削除・再作成するため、初回以外は必要なデータを保全します。`.env.local`は`db:env`で生成し、共有検証環境のキーをコピーしたり、接続先を`app.github.dev`に書き換えたりしません。

### 4. 自動テストを実行する（Codespaces内）

`db:test`が失敗0件で終了したら、ブラウザーテスト用のChromiumとOSライブラリを導入できます。

```bash
npx --no-install playwright install --with-deps chromium
```

アプリの開発サーバー・プレビューを停止して、[検証コマンド](#検証)を順に実行します（`test:install`は上のコマンドで実施済み）。自動テストはCodespace内のlocalhostを使うため、PCへのポート転送は不要です。DBテスト・`test:auth`はこの専用DBだけに対して実行し、複数のテストを同時実行しません。

### 5. 会員機能を自分のPCのブラウザーで確認する

まず**Codespaces内**で開発サーバーを起動したままにします。

```bash
npm run dev -- --hostname 0.0.0.0 --port 3000
```

次に**自分のPC**へ[GitHub CLI](https://cli.github.com/)をインストールし、WindowsならPowerShell、Macならターミナルで以下を実行します。これはCodespaces内のターミナルで実行するコマンドではありません。

```sh
gh auth login --hostname github.com --git-protocol https --web
gh codespace ports forward 3000:3000 54321:54321 54324:54324 --repo Yoshiharu23/Machine_Web-Develop
```

自分のCodespaceを選択し、転送用ターミナルを開いたままにします。認証スコープ不足の案内が出たら、PC側で`gh auth refresh --hostname github.com --scopes codespace`を実行して再試行します。PC側の同じポートを使う別の開発サーバーやローカルSupabaseがある場合は、先にそちらを停止してください。[GitHub CLIのポート転送](https://cli.github.com/manual/gh_codespace_ports_forward)は既定でPCの`127.0.0.1`だけを待ち受けます。`--all-interfaces`は付けません。

| PCで開くURL | 用途 |
| --- | --- |
| `http://127.0.0.1:3000/login` | 会員ログイン・プロフィール・出席などの操作確認 |
| `http://127.0.0.1:54324` | 架空ユーザー宛てのローカル認証メールの確認（外部へは配信されない） |

Supabase APIの`54321`も転送するため、ブラウザーからの認証処理がCodespaceのDBへ届きます。ログインは`member@example.test`、パスワードは**Codespaces内**で`cat supabase/.temp/test-password`を実行して確認します。再設定メールのリンクも同じPCのブラウザーで開き、リンクに含まれる`localhost`／`127.0.0.1`をプレビューURLに置き換えないでください。

Portsの公開範囲はすべて**Private**に保ち、DB・API・Studio・メール画面をPublicへ変更しません。`.env.local`やテスト用パスワード、メール内の認証リンクは共有・コミットしないでください。本人PCでのセットアップ確認が必要な[#49](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/49)は、Codespacesでの成功だけで完了扱いにしません。

### 6. 作業を保存・停止し、次回再開する

変更は`feature/`ブランチへコミット・pushし、PRを作成します。終了時はアプリとPC側のポート転送をそれぞれ`Ctrl+C`で止め、Codespaces内で`npm run db:stop`を実行します。その後、[自分のCodespaces一覧](https://github.com/codespaces)の対象の「…」から**Stop codespace**を選びます。ブラウザーのタブを閉じるだけで停止したとは判断しません。

停止中もストレージの利用量は残ります。不要なCodespaceを削除する際は、先に変更のpushと必要なデータの保全を確認してください。Codespaceは共有検証環境や永続バックアップの代わりにはしません。[利用料金・停止時の扱い](https://docs.github.com/en/billing/concepts/product-billing/github-codespaces)。

次回は同じCodespaceを開き、リポジトリのルートで`nvm use 24` → `docker info` → `npm run db:start` → `npm run dev -- --hostname 0.0.0.0 --port 3000`を実行します。PC側も手順5のポート転送を再開します。通常の再開時に`db:reset`は不要です。Codespaceを新規作成した場合は初回手順から用意し直してください。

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
| [Windows開発環境とテスト実行](docs/windows-setup.md) | PowerShell、Docker Desktop、ローカルSupabase、テストの構築手順 |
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
