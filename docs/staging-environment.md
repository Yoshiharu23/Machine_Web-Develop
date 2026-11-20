# 共有検証環境

更新日：2026-10-05。親は[B24 / #29](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/29)、実作業は[B24-01 / #48](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/48)。ユーザーは共有検証環境の先行準備と無料枠のみの利用を指定した。

本書は共有検証環境の実体・配備履歴・検証結果を扱う。本番の所有者・費用・復旧方針は[G03本番運用・費用・復旧計画](g03-production-operations-plan.md)、文書全体の役割と完了状況は[ドキュメントの役割と完了状況](documentation-map.md)を参照する。

## 構成と現在の状態

| 対象 | 設定・状態 |
| --- | --- |
| 管理・配備 | Yoshiharu23。開発者はvetagevle・GOAT-masaを含む3名。各自で実装し、共有環境で結合確認する |
| DB / Auth | Supabase Freeの独立プロジェクト `machine-web-staging` を東京（ap-northeast-1）に作成済み |
| Supabase組織 | `Machine Web 検証` をFreeで作成済み（2026-09-30）。既存の別プロジェクトは使用しない |
| アプリ | [Render Free Web Service](https://machine-web-staging.onrender.com)をSingaporeに配置済み。main、自動デプロイOFF、ヘルスチェック `/login` |
| 費用 | 無料枠のみ。有料への変更・追加課金・決済方法の登録は行わない。無料枠で利用不可なら停止して状況を記録する |
| データ | 架空資料と本人別・役割別の検証アカウント。本番データをコピーしない |
| 進捗 | DBへの6件のSQL適用済み（出席用2テーブルを含む）。所有者本人のログインとBrevo経由の試験メール配達を確認済み。他開発者の会員設定は完了し、本人による受け入れは継続中。Yoshiharu23の運用Writeと検証用活動7件を設定済み |

Next.jsのNode.jsサーバー機能を利用する。[render.yaml](../render.yaml)はFreeを明示し、`autoDeployTrigger: checksPass` によりmainのCI成功後に自動配置する（2026-11-20の方針変更、[#104](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/104)）。DB適用は手動で、変更がある場合は[CD手順](continuous-delivery.md)に従いマージ前に適用または配置停止を判断する。2026-10-01にCI成功済みのmain `d46d2e2` を初回配置した。PRごとのプレビューから同じ共有DBへ自動接続しない。

Render Freeは15分アクセスがないと休止し、次回アクセス時の起動に時間がかかる。無料時間・転送・ビルド枠を使い切った場合の停止を許容し、常時稼働させるための定期アクセスは作らない。DBはSupabaseへ置き、アプリの一時ディスクには永続データを保存しない。[Render無料枠](https://render.com/docs/free)、[Next.js配置](https://render.com/docs/deploy-nextjs-app)。Vercel Hobbyは非公開リポジトリのコミット作者とアカウント所有者に制約があるため、今回の複数人開発では第一候補から変更した。[Vercelの共同開発制約](https://vercel.com/docs/deployments/troubleshoot-project-collaboration)。

## 初回構築の記録（2026-09-30）

- 管理画面：[machine-web-staging](https://supabase.com/dashboard/project/afyqdlzryonojsrsriek)。project ref：`afyqdlzryonojsrsriek`。組織：Machine Web 検証。作成前に月額0ドルを確認した。
- 適用元：`main`の`f654645`。既存の5件をSupabase MCPから順に適用し、適用成功を確認後、今回の5行の履歴だけを元のバージョンへ合わせた。既存SQLファイルは変更していない。以降の適用はCLIの`migration list`と`db push --dry-run`で履歴を照合する。
- 適用済み：`20260926000000`、`20260926010000`、`20260928000000`、`20260928010000`、`20260929000000`。部門マスター3件も投入済み。
- SQL確認：publicの13テーブルすべてでRLS有効。anonからは部門3件を取得し、会員・資料・分類は0件。現状は架空会員・資料をまだ投入していないため、データがある状態での認可確認は別途必要。
- RPC権限：anonは全5 RPCの実行不可。`configure_member`はauthenticatedも実行不可。資料管理RPCは内部で現在の会員資格・担当・ACLを確認する既存実装を適用している。
- Auth：自己登録を無効化、匿名ログイン無効・メール確認有効を確認。最小パスワード長12を保存。Site URL・callbackは配置URL確定後に設定する。現在のFree管理画面ではメールテンプレート編集に外部SMTP等が必要と案内されているため、メール設定・受け入れは未完了。
- Supabase管理画面に障害案内とUnhealthy表示を確認した。その後MCPのプロジェクト状態はACTIVE_HEALTHYだが、DB SQLの成功だけでAuth/APIの正常稼働とは判定しない。アプリ配置時に再確認する。
- Yoshiharu23本人が検証用Authアカウントを作成したことを確認。会員プロフィールの確認・設定とログイン受け入れは未完了。後続の会員状態確認とRenderサービス作成は操作が承認されなかったため実行を止めている。Renderプラグイン、Machine_Web-Developワークスペース、GitHub Appの接続は確認済み。

Advisorの確認結果：セキュリティERRORは0。資料管理の2つのSECURITY DEFINER RPCがWARN（認証済みユーザーから実行可能）となるため、内部認可を含めて実ログインで検証する。[警告の説明](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable)。監査・送信記録の3テーブルは全件拒否を意図してポリシーを設けていないINFO。[説明](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy)。性能INFOは外部キー索引不足7件と未使用索引4件。小規模な空DBの初回検証で直ちに索引を削除せず、B21/B23で実データ量と実行計画を見て判断する。[外部キー索引](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys)、[未使用索引](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index)。

## アプリ配置の記録（2026-10-01）

- アプリ：[共有検証サイト](https://machine-web-staging.onrender.com)、[ログイン](https://machine-web-staging.onrender.com/login)。RenderのMachine_Web-DevelopワークスペースにFreeサービスを作成。
- [Render管理画面](https://dashboard.render.com/web/srv-dav60uvlk1mc73f0r290)。サービス `srv-dav60uvlk1mc73f0r290`、初回デプロイ `dep-dav60vvlk1mc73f0r65g`。main `d46d2e2d020508c685571c081199ed3a7334b178`、[CI成功](https://github.com/Yoshiharu23/Machine_Web-Develop/actions/runs/36840527908)。Liveを確認。
- 自動デプロイ・PRプレビューはOFF。ヘルスチェック `/login`。既存render.yamlと同じビルド・起動コマンド、Node.js 24を使用。アプリにはpublishableキーのみ設定し、管理キーは渡していない。
- SupabaseはACTIVE_HEALTHY。マイグレーション5件を照合し、DBのリセット・再適用はしていない。Site URLはアプリのOrigin、Redirect URLsはその `/auth/callback` 1件だけを保存。
- 作成済みのYoshiharu23本人アカウントに、一般会員・所属なし・運用役割なしの初期プロフィールを設定。監査1件を確認。本人はパスワード不明・未設定と回答しており、実ログインは未確認。他アカウントの本人対応や権限は推測しない。
- DBロールを使った読み取り確認では、anonは部門3件のみ、一般会員は本人プロフィール1件のみを取得。所属外・運用権限はfalse。これは実ログインや資料操作の受け入れを代替しない。
- 公開ページとログイン画面のHTTPS応答、noindexヘッダー、ブラウザーで未ログイン `/app` がログイン画面へ戻ることを確認。Renderのアプリエラーログは検査時点で0件。

### パスワード設定と無料メールの制約

新しいSupabase Freeプロジェクトでは標準SMTP利用時にメールテンプレートを編集できない。[公式変更履歴](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)。PR #54の標準メールPKCE callback対応はマージ済み。2026-10-02に `55dfc90d` を再配置し、所有者本人からログイン成功の報告を受けた。

現在の検証環境では、2026-10-06に後述のtoken_hashテンプレートへ変更した。本人が検証アプリの「パスワードを忘れた方・メールの再送」から送信するか、本人・宛先を照合した運用担当者がDashboardから再設定メールを送る。本人のブラウザーで最新のメール内リンクを開き、「確認して続ける」を押して12文字以上のパスワードを設定し、ログインする。パスワード・メールリンク・認証コードはチャットやIssueへ貼らない。期限切れ、使用済みの場合は再送する。

標準メールへ戻す場合はPKCE方式となり、**本人がアプリから送信を依頼した同じブラウザー**で開く必要がある。メール内のSupabase確認URLが先に消費され、アプリでは確認ボタンのPOSTでコードをセッションへ交換する。アプリcallbackのGETは交換しないが、標準メール自体のリンクスキャンによる消費を完全には防げない。Dashboardの「Send password recovery」はアプリのverifier Cookieを作らないため、標準テンプレートのままでは使わない。

標準SMTPはSupabase組織のチーム登録アドレスに送信先が限定されるため、2026-10-02にBrevoの外部SMTPへ切り替えた。メール配送だけのためにSupabase管理権限を付与しない。他の開発者のメール配送、招待受諾、資料操作・権限回収、3名それぞれの受け入れは残件。

## 認証メールの配送（B24-01-02 / #58）

[メール配送課題 #58](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/58)で管理する。Supabase Authが確認リンクを発行し、Brevoがメールを配送する。RenderへSMTPキーを設定する必要はない。

| Supabase SMTPの項目 | 設定 |
| --- | --- |
| Enable custom SMTP | 有効 |
| Sender email address | BrevoでVerifiedとなった所有者の送信元。実値は管理画面で管理 |
| Sender name | Machine-economics |
| Host / Port | `smtp-relay.brevo.com` / `587` |
| Username | **Brevo SMTP画面のLogin**。キーの名前やBrevoログイン用メールとは別 |
| Password | **SMTPキーの値**。APIキー、キーの名前、Brevoのログインパスワードを使わない |
| Minimum interval per user | 60秒 |

設定はSupabaseのAuthentication → Emails → SMTP Settingsで保存する。キーはチャット・Issue・Git・スクリーンショットへ記録しない。更新時は新しいSMTPキーを設定して配達確認してから古いキーを無効化し、Brevo画面の有効期限も管理する。

2026-10-02の試験では `535 5.7.8 Authentication failed` が発生した。UsernameにSMTPキーの名前が入っていたため、BrevoのLoginへ修正した。その後、検証アプリの再設定フォームから所有者宛てに送信し、**2026-10-02 18:07 JSTのSent / Deliveredを2026-10-03にBrevoログで確認**した。Deliveredは相手側メールサーバーへの配達を示す。本人の受信箱・迷惑メールフォルダーでの受信やリンク操作、他の宛先への配達は別途確認する。

無料枠は確認時点でBrevoが1日300通。Supabaseの外部SMTP有効化時の案内は1時間30通であり、実際の上限は両サービスの設定に従う。送信元がGmailのため、試験メールのFromはBrevo側ドメインへ置換されていた。独自ドメインなしの暫定構成として実配送を確認し、恒久運用の送信ドメイン認証は別途検討する。有料プラン・ドメイン購入は行っていない。[Supabase標準SMTPの制限](https://supabase.com/docs/guides/auth/auth-smtp)、[Brevo無料枠](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan)、[送信元置換の仕様](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders)。

### 招待メールのテンプレート

2026-10-03、クラウドのInvite userを[検証環境用テンプレート](../supabase/templates/invite-staging.html)へ更新。件名は「【Machine Economics】会員アカウントへの招待」。`SiteURL`が検証アプリのOrigin（末尾スラッシュなし）であることを確認し、`{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=invite`へ直接案内する。Dashboardからの招待でも、可変のRedirectToに依存せず確認画面を開ける。GETでは検証せず、アプリの確認ボタンのPOSTで既存の`verifyOtp`を使う。再読込後に本文の保存を確認し、実在する招待先での受諾試験は本人照合後に行う。

ローカル用の`invite.html`・`config.toml`は変更しない。

### 再設定メールのテンプレート

2026-10-06、クラウドのReset passwordを[検証環境用テンプレート](../supabase/templates/recovery-staging.html)へ更新。件名は「【Machine Economics】パスワード再設定」。リンクを`{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=recovery`へ変更し、送信を依頼したブラウザーのPKCE Cookieに依存せず、受信者のブラウザーで既存の確認画面を開く。Site URLは`https://machine-web-staging.onrender.com`（末尾スラッシュなし）、Redirect URLsはその`/auth/callback`のみであることを確認した。

トークンはGETでは消費せず、本人が「確認して続ける」を押したPOSTで既存の`verifyOtp`が検証する。有効期限・一度限りの利用はSupabase Authが判定する。メール所有の確認やパスワード設定を担当者が代行しない。アプリ変更・再配置・DB更新は不要で、ローカル用`recovery.html`も変更しない。テンプレート変数の仕様は[Supabase公式資料](https://supabase.com/docs/guides/auth/auth-email-templates)を参照。

既に招待受諾済みで有効な会員レコードを持つvetagevle宛てに、2026-10-06 16:21 JSTにDashboardから再設定メールを送信。Supabaseの送信日時更新とBrevoのSent / Deliveredを確認した。本人によるパスワード設定・実ログインの完了は未確認で、[#58](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/58)で受け入れを継続する。

### 他の開発者の利用開始

1. 本人のメールアドレスと既存AuthアカウントのUUIDを所有者が照合する。推測で既存アカウントの資格・パスワードを変更しない。
2. アプリ側の有効な会員レコードも必要。Authだけにユーザーを追加しても会員画面は使えない。本人照合後、最小の一般会員資格を設定して監査を記録し、所属・運用役割は別途合意する。
3. 招待未受諾者は招待メール、受諾済みの登録者は再設定メールを使う。本人が検証アプリから依頼するほか、運用担当者は上記のクラウド用テンプレートが保存済みであることを確認して、Authentication → Users → 対象会員 → Send password recoveryから送信できる。既存アカウントを削除・再作成しない。アプリの再設定フォームは未登録宛先でも登録有無を明かさないため、画面の送信案内だけで配達成功と判定しない。
4. BrevoのTransactional → Email → Logsで対象のSent / Deliveredまたは失敗理由を確認する。本文プレビューや認証リンクをIssueへ転記しない。
5. 本人が最新メールを受信し、自分のブラウザーでリンクを開いてパスワードを設定する。その後、本人専用アカウントで会員ホーム・マイページと許可範囲を確認する。古い標準PKCEメールは使わず再送する。

## ユーザーネーム設定の配置（2026-10-03）

PR #57マージ後のmain `0bc5fd5e7af90fb035fc846f9b3741dde3976ecb`（[CI成功](https://github.com/Yoshiharu23/Machine_Web-Develop/actions/runs/36959241429)）を手動再配置。`dep-db0d0tm0tbcc73fa7lk0`がLiveとなり、会員ナビゲーション・ヘッダーから`/app/me`で本人の表示名を変更できる版を配信する。Free・自動デプロイOFFを維持し、DBマイグレーションは追加していない。

## 出席機能の配置と検証担当（2026-10-05）

PR #62のmain `4cc11987da3fe0dfeaa0aef00ddaf77b93735ec0`（[CI成功](https://github.com/Yoshiharu23/Machine_Web-Develop/actions/runs/37202518848)）を配備。Render `dep-db1ggqtg1s2s73a2t46g` は11:17 JSTにLive。先に出席マイグレーションを適用し、MCPの自動採番履歴の当該1行をリポジトリの `20261004030825` へ揃え、6件の履歴を照合した。

出席2テーブルのRLS、公開RPC2件のanon実行不可、直接書き込みの拒否を確認。既存会員・Authユーザーは保持した。公開・ログイン画面200、未ログインの出席・活動管理からログインへの遷移、配備後のアプリerrorログ0件を確認。詳細は[#48の配置記録](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/48)。

その後、ユーザー指定に従いYoshiharu23へ`operator`と3部門の担当範囲を付与し、監査1件を記録した。これは検証アプリ内のWriteで、本人プロフィール・所属・他の会員の役割は維持。運用責任者への昇格や本番・インフラの追加権限は付与していない。本番担当はアプリ開発部門長（氏名未定）とする。権限の境界は[権限管理](access-control.md)を参照。

共有検証DBへ架空活動7件を登録し、Yoshiharu23のDBロールで登録・閲覧・編集・出席者取得を検証した。配置や設定を再実行して活動を重複登録しない。活動IDや日時はDBの現状を確認し、画面から更新する。[検証用活動と操作手順](attendance.md#共有検証環境で試す)を参照。

## DB作成・初期設定

1. `Machine Web 検証`組織でFreeの `machine-web-staging` を作成する。リージョンは日本に近い利用可能な地域を選ぶ。DBパスワードは所有者の秘密値保管先で管理する。
2. project ref・Freeプラン・対象が空の検証DBであることを確認する。組織名だけで接続先を判断しない。
3. CIが成功した`main`のマイグレーションを順に適用する。CLIを使う場合は、この環境用の作業コピーで `supabase link --project-ref <検証ref>` → `supabase migration list --linked` → `supabase db push --linked --dry-run` で対象と差分を確認してから `supabase db push --linked` を実行する。認証情報を引数・Issue・ログへ書かない。
4. `supabase/seed.sql`は部門マスターのみ。初回に対象を確認して適用する。`db:reset`・`db:seed`・`db:test`・`test:auth`・`access:local`は共有環境では実行しない。
5. Authはメール認証を有効にし、一般の自己登録と匿名登録を無効にする。最小パスワード長12、Site URLを固定の検証アプリOrigin、Redirect URLsをその `/auth/callback` のみに設定する。ローカル用`config.toml`がクラウドへ自動反映されたとは扱わない。
6. 独自SMTP等で編集できる場合は招待・再設定テンプレートを `supabase/templates/` に合わせる。標準SMTPの再設定は前述のPKCE対応版を使用する。標準メール送信の宛先・送信量制限を管理画面で確認する。無料枠のメール制限で送れない場合は、メール受け入れ検証を未完了として記録し、有料SMTPへ勝手に変更しない。
7. 各開発者の独立したテストアカウントを作り、一般会員・担当運用者・停止ユーザーを使い分ける。初期の管理設定は所有者だけが行う。本人・対象UUID・操作理由・日時を記録し、管理キーをアプリや他の開発者へ共有しない。既存RPCの固定actorは本人識別の証拠にならないため、B23で別途改善する。

## アプリの設定と配備

[.env.staging.example](../.env.staging.example)に必要な変数名を定義している。実値は配置先に設定し、リポジトリへコミットしない。通常の会員機能には公開キーと公開URLを使用し、Drive資料の同期・検索にはサーバー専用の`SUPABASE_SERVICE_ROLE_KEY`も必要である。DBパスワード・管理APIトークンは不要。

| 変数 | 意味 |
| --- | --- |
| `NEXT_PUBLIC_APP_ENV` | `staging`。未指定時はlocal専用で、クラウド接続を許可しない |
| `NEXT_PUBLIC_SUPABASE_PROJECT_REF` | 専用の20文字project ref |
| `NEXT_PUBLIC_SUPABASE_URL` | 上記refと完全一致する `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 同プロジェクトのpublishable / anonキー。管理キーは拒否 |
| `SUPABASE_SERVICE_ROLE_KEY` | Driveキャッシュの同期・検索専用のサーバーキー。ブラウザーへ公開しない |
| `APP_ORIGIN` | 固定のHTTPS Origin。パス・末尾スラッシュ・ワイルドカードは禁止 |

1. Renderで対象リポジトリだけを接続し、[render.yaml](../render.yaml)からFree Web Serviceを作る。別サービス・有料DB・ディスク・Cronは作らない。
2. 固定の `onrender.com` URLを確認して環境変数を入力する。ビルド前と起動前に `npm run check:staging` が設定を検証する。これは形式の検査であり、接続成功の証明ではない。
3. ビルドは `npm ci --include=dev && npm run check:staging && npm run build`、起動はRenderの`PORT`へバインドする。Node.js 24を使用する。
4. `NEXT_PUBLIC_*`はビルド時に固定されるため、値を変えたら再ビルドする。別DB向けのビルド成果物を流用しない。`NODE_ENV=staging`は使わず、`NODE_ENV=production`で動かす。
5. 外部から公開入口・ログイン画面・未ログインの会員ページ拒否を確認する。noindexヘッダーは検索エンジン向けで、アクセス制御の代わりではない。

## 受け入れと復旧

- 3名が別アカウントでログインし、本人の情報だけが表示されることを確認する。
- 許可済み資料の検索・詳細・操作、所属外・機密・停止・権限回収の拒否を確認する。Drive実接続が未完了なら外部ファイルの最終確認はB07に残す。
- 招待・再設定メールが使える場合は、固定callback・トークン消費・再利用拒否も確認する。アカウント作成メールは承認した宛先だけへ送る。
- 配備コミット・マイグレーション一覧・確認日・公開URL・未確認項目を#48へ記録する。成功を確認するまでDoneへ移さない。
- 共有DBは3名の操作確認中にresetしない。SQL変更はバックアップと互換性を確認し、必要なら修正マイグレーションで戻す。アプリは前の検証済みコミットへ戻し、DBとの互換性を確認する。
- 無料枠停止・障害時は#48へ状況を記録し、復旧後に再確認する。本番用の可用性・バックアップ保証はこの環境の完了条件に含めない。

参考：[Supabaseの環境分離とマイグレーション](https://supabase.com/docs/guides/deployment/managing-environments)。

## 問い合わせの参加者限定検証（未配置）

B14の非公開写真StorageとDriveキャッシュ書込にはサーバー専用の`SUPABASE_SERVICE_ROLE_KEY`も必要。基本的な認証・一覧閲覧は公開キーと会員セッションで動作する。問い合わせの本人確認・非会員受付を共有検証で有効にする場合は、別途サーバー専用の秘密キーとメール送信設定が必要になる。[問い合わせの開発資料](contact-development.md)と[設定例](../.env.contact-staging.example)に従い、レビューした構成にだけ追加する。公開キーを置き換えたり、管理キーへ `NEXT_PUBLIC_` を付けたりしない。

コード・設定例をローカル実装した段階で、配置先の設定変更・秘密値登録・問い合わせSQLのクラウド適用・受付開始は未実施。`CONTACT_STAGING_ENABLED` は既定0。参加者・送信元・担当権限・固定URL・メール到達を確認してから共有検証だけ有効にする。
