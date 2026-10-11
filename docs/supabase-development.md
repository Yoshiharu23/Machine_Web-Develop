# 開発用Supabase

開発では、ローカルのPostgreSQL・AuthとCI内の使い捨て環境を使う。Supabaseクラウドへのログイン・プロジェクト作成・本番接続は不要。CLI 2.118.0をdevDependencyに固定し、すべてnpm経由で実行する。

## 初回セットアップ

Windowsでは[READMEのWindows向け手順](../README.md#windowsでのセットアップ)を使う。Docker DesktopのWSL Integrationを有効にし、WSL 2のUbuntu側でnpmコマンドを実行する。以下のbrew・Colima・DOCKER_HOSTの設定はMac用。

GitHub Codespacesの場合は[READMEのCodespaces向け手順](../README.md#github-codespacesでのセットアップ)を使う。DBはCodespaceごとに用意し、共有検証DBへは接続しない。実際のCodespaces上での実行は未確認。

Node.js 24系・npm 11系とDocker互換環境が必要。Docker Desktopをすでに使っている場合は起動しておく。今回のMacではDocker CLIとColimaを導入し、専用の`machine-web`プロファイルを使う。

```bash
brew install colima docker
colima start --profile machine-web --activate=false --cpus 2 --memory 4 --disk 30 --vm-type vz
export DOCKER_HOST="unix://$HOME/.colima/machine-web/docker.sock"
docker info
```

`--activate=false`で他のDocker接続先を変更しない。このプロファイルを使うターミナルでは上記のDOCKER_HOSTを設定する。`export`は現在のターミナルだけに有効なので、新しいターミナルを開いたら再設定する。`docker info`が`/var/run/docker.sock`への接続エラーになる場合は、この設定を確認する。VMはメモリ4 GiB、データディスク上限30 GiB、別途ルートディスクを使用する。ログイン時の自動起動は設定しない。

このPCのDocker更新時には旧docker-completionのリンクと競合したため、補完専用のリンクを外してDockerをリンクし直した。新規環境で同じエラーが出た場合に限り、`brew unlink docker-completion`、`brew link docker`で解消する。

リポジトリのルートで実行：

```bash
npm ci
npm run db:start
npm run db:reset
npm run db:env
npm run db:test
npm run dev
```

初回の`db:start`はDockerイメージを取得するため時間がかかる。リセットは**このプロジェクトのローカルDBを削除・再作成**し、SQLと架空ユーザーを再投入する。本番のバックアップや移行コマンドではない。手元で追加した開発データが必要なら、リセット前に保全する。

| ローカルURL | 用途 |
| --- | --- |
| `http://127.0.0.1:54321` | Auth・REST API |
| `http://127.0.0.1:54323` | 開発用Studio |
| `http://127.0.0.1:54324` | ローカルのメール確認 |
| `localhost:54322` | 開発用PostgreSQL |

B04で `/app` を認証必須にし、招待・再設定・セッション更新・会員資格による認可を追加した。会員本人の情報だけを取得する。B05で部門・運用管理の画面導線を、B07で[担当資料の管理画面](material-management.md)を追加した。B08で[会員向け資料ライブラリ](material-library.md)を追加した。イベント機能は準備中として案内する。詳細は[認証と権限管理](authentication.md)を参照。ローカルのAuthでログインが成功することと、会員として業務データを取得できることは別の条件として検証する。

Authは`auth.enable_signup=false`で自己登録を拒否する。メールログインに必要な`auth.email.enable_signup`は有効にする。両方をfalseにするとメールログインまで無効になるため、自己登録拒否と既存ユーザーのログインを別々にテストする。

## 設定・秘密値の扱い

- `db:env`は起動中のローカルCLIからURL・公開キー・ローカル専用サーバーキーを取得し、Git管理対象外の`.env.local`へ書く。サーバーキーはB14の非公開写真StorageやDrive同期に使い、`NEXT_PUBLIC_*`には含めず、値を表示しない。
- 手書きの`.env.local`は上書きしない。すでにある場合は別名へ退避してから生成し、必要な設定を戻す。設定例をそのままコピーした状態でも、まず退避する。
- このコマンドで生成したファイルは再生成可能。設定変更後はNext.jsを再起動し、本番モードの確認時は再ビルドする。
- SDK接続設定はURL・公開キーを検査する。ローカル設定では`http://127.0.0.1:54321`と`http://localhost:54321`のみ許可する。共有検証への接続は[専用設定](staging-environment.md)を明示したアプリだけに許可し、管理スクリプトはローカル専用のままにする。
- テスト用の管理クライアントはCLIからローカルのキーを取得する。アプリでは非公開写真・Drive同期等の認証・認可済みサーバー処理だけが`SUPABASE_SERVICE_ROLE_KEY`を使う。ブラウザーの画面コードやNEXT_PUBLIC変数へ渡さない。
- 開発用DB・API・Studio・メール画面をインターネットへ公開しない。個人のCodespacesはREADMEに従い、本人の無料枠内・Privateポート・架空データで使用する。会員機能の手動確認ではPCのループバックへ転送する。組織負担や共有用途でクラウド開発環境を採用する場合は、G03で所有者・費用・接続設定を決める。
- `supabase status`の生の出力には管理用キーが含まれるため、Issue・PR・CIログへ貼らない。用意したnpmコマンドはキーを表示しない。

## 初期スキーマとデータ

正本は[supabase/migrations](../supabase/migrations/20260926000000_member_foundation.sql)。SQLには本番・個人データを含めない。

| テーブル | 責務 |
| --- | --- |
| departments | 公開可能な3部門のマスター |
| members | Auth利用者に対応する会員資格（active / suspended / withdrawn）と表示名 |
| department_memberships | 複数所属を含む会員と部門の関係 |
| member_operation_roles | operator / operations_lead。開発者の技術権限は含めない |
| operator_department_scopes | 運用の担当部門。会員所属・運用役割とは別に照合する |
| materials | B06の資料メタデータ。閲覧ACLはaccess_resourcesを参照 |
| material_audit / material_requests | B07の資料操作監査・再送判定。一般利用者には直接アクセスさせない |
| material_departments / material_categories | 閲覧権限と独立した複数部門分類・カテゴリ辞書 |

全テーブルでRLSを有効化する。departmentsは公開。有効会員は自身の会員・所属・役割・担当範囲を読め、表示名だけ更新できる。B04マイグレーションでaccess_resources・resource_grantsによる閲覧許可とaccess_auditによる権限変更の監査を追加した。現在のDB型は[src/types/database.ts](../src/types/database.ts)で管理し、SQL変更時に更新する。

`seed.sql`は部門を投入する。ログイン可能な利用者は`db:seed`がAuth管理APIで作成し、内部のauthテーブルへ直接INSERTしない。B06では年度なし・複数部門・機密の架空資料3件も同期する。データ定義と切り戻し検証は[資料メタデータ・分類](material-metadata.md)を参照。

| 架空アカウント | 状態・所属・役割 |
| --- | --- |
| member@example.test | 有効会員・ファイナンス |
| multi@example.test | 有効会員・ファイナンス＋AI・データ |
| operator@example.test | 有効会員・アプリ開発・運用担当・同部門担当 |
| lead@example.test | 有効会員・ファイナンス・運用責任者 |
| suspended@example.test | 停止済み会員・AI・データ |

パスワードはseed時にランダム生成し、`supabase/.temp/test-password`（Git対象外、所有者のみ読み書き）へ保存する。テストは自動で読み込む。再seed時にパスワードを更新し、同じメールのユーザーとその関連データだけを同期する。実在会員の情報をfixtureに置かない。

## 日常操作と再現確認

```bash
# 利用者・関連データだけを再投入（既存の架空ユーザーを重複させない）
npm run db:seed
npm run db:test

# SQLを空のローカルDBへ再適用し、fixtureも作成
npm run db:reset
npm run db:test

# 停止（データボリュームは保持）
npm run db:stop
colima stop --profile machine-web
```

別の作業環境でも、同じコミットをcloneし初回セットアップの順で再現する。マイグレーションを追加したらリセットして空DBからの適用を確認する。適用済みSQLの書き換えは避け、修正は新しいマイグレーションで行う。

Supabaseポート等の構成は`supabase/config.toml`で管理する。変更時は停止・再起動し、URL検証・テスト・`.env.local`も揃える。`db:reset`は常に`--local`を指定し、`--linked`や追加の接続先フラグをnpm経由で渡すことは拒否する。

## 自動検証

- `npm run test:unit`：設定不足・不正URL・本番URL・管理用キーの拒否。
- `npm run db:test`：ローカル実DBとAuthで、5アカウントのログイン・本人検証・ログアウト、3部門、複数所属・役割・担当範囲、本人限定のRLS、部門・機密の拒否、停止・退会・権限変更の即時反映、自己昇格拒否、外部キー・一意・チェック制約を確認する。
- 自己登録が`signup_disabled`で拒否されることも確認する。
- B06の単体・DBテストは資料の入力制約、分類とACLの分離、機密・非表示資料の拒否、復元も確認する。`npm run db:test:rollback`はローカルのトランザクション内で逆DDLと再適用を検証し、最後にROLLBACKして既存データを保持する。
- CIの`Supabase checks`：新しいLinuxランナー内で起動・空DBへのリセット・上記テスト・再seed・再テスト・停止を実行する。クラウド認証情報やGitHub Secretsは不要。
- 公開画面のテストは独立して動く。`db:env` と `build` の後、`test:auth` で実際の認証・メールをPCとスマートフォンで検証する。

接続エラー時はDocker VM・DOCKER_HOST・ポート競合・`db:start`を確認する。Auth利用者がない場合は`db:seed`、SQLが古い場合は必要な開発データを保全して`db:reset`を実行する。サービス停止や型チェックの失敗を成功扱いにせず、CI resultはSupabase checksの成功も必須とする。

実装の参照先：[Supabaseのローカル開発](https://supabase.com/docs/guides/local-development/cli-workflows)、[SSRクライアント](https://supabase.com/docs/guides/auth/server-side/creating-a-client)。Next.js用のサーバークライアントは、Server Componentで読み取り、Server ActionでCookie書き込みを行う。proxyはセッションを更新し、各ページ・APIとRLSが認可する。

## 複数人でのDB開発

Yoshiharu23・vetagevle・GOAT-masaは、それぞれのPCでDockerとローカルSupabaseを起動する。DBの構造は`supabase/migrations/`、架空データは`supabase/seed.sql`と`scripts/seed-local.ts`をGitで共有する。DBのデータファイル・`.env.local`・`supabase/.temp/`・認証情報は共有しない。

1. 同じ`main`から各自の`feature/`ブランチを作り、Issueに主担当と変更対象テーブルを記録する。
2. DB変更は一意な日時を付けた新しいマイグレーションにする。同じテーブル・関数・RLSを変更する場合は、依存関係とマージ順を先に調整する。
3. 自分のローカルDBで`npm run db:reset`、`npm run db:test`、`npm run db:test:rollback`を実行する。リセットで必要な手元データが失われないよう、実行前に保全する。
4. PRにはスキーマ、RLS、既存データへの影響、復旧方法、検証結果を記載する。作成者以外の開発者1名がレビューし、CI成功を確認する。
5. マージ前に最新`main`を取り込み、SQLの適用順と両方の変更を含む空DBからの再構築を確認する。共有済み・適用済みのSQLを上書きせず、修正SQLを追加する。
6. 他の開発者は更新後の`main`を取得し、必要なローカルデータを保全して再構築する。既存データを残す適用確認では`npx --no-install supabase migration up --local`を使う。再seedは既存fixtureを初期状態に戻す。

各自のPCが別ならDB初期化・自動テストを並行実行できる。同じPCの複数worktreeは同じSupabaseプロジェクトID・ポートを使うため、worktreeを分けるだけではDBは分離されない。現在の設定では同一PC上のDBテスト・seed・resetを直列に実行する。

| 環境 | 使う人・目的 | 状態 |
| --- | --- | --- |
| 各自のローカルDB | 各開発者が実装・初期化・自動テスト | 再現手順あり。新規参加者のPCでの起動確認は別途必要 |
| CI用DB | PRごとの使い捨て環境で自動検証 | GitHub Actionsで構築 |
| 共有の検証用DB | 開発者・運用担当者が統合後の操作を確認 | Supabase FreeにDB作成・SQL適用済み。アプリ配備と操作確認はB24-01 / #48で準備中 |
| 本番DB | 実運用 | 本番導入は後続課題 |

共有の検証環境を用意した後は、本人別・役割別のテストアカウントと架空データで操作確認する。現在の`db:test`や`test:auth`は権限の変更やコンテナ停止を含むため、共同利用するDBでは実行しない。環境の初期化担当・実施時間を決め、操作確認中のリセットを避ける。アプリの共有検証設定は[共有検証環境](staging-environment.md)を参照。管理スクリプトと自動テストは引き続きローカル専用とする。

`access:local`と権限変更RPCの監査には既存の固定ラベル`developer:Yoshiharu23`が残っており、複数の人間の実行者を識別できない。各自の架空データ検証専用とし、このラベルを実行者の証明に使わない。共有環境で複数人へ管理権限を付与する前、および本番導入前に、B23で本人識別を伴う管理経路を整備する。検証DBの初期設定はYoshiharu23だけが行い、対象・理由・日時を別途記録する。
