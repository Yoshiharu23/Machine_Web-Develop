# 本番環境の設定と配置

[B24-02 / #102](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/102) のコード・配置手順。所有者・費用・復旧判断は [G03](g03-production-operations-plan.md)、共有検証は [共有検証環境](staging-environment.md) を参照する。

## 本番構成

- 本番ドメインは `https://ritsmceconomics.com`（2026-12-08のユーザー訂正）。
- `NEXT_PUBLIC_APP_ENV=production` の接続・認証と `npm run check:production` を追加した。
- [render.production.yaml](../render.production.yaml) はRender Hobby（管理操作1名）で有料compute `0.5c-512mb` 1台、自動配置OFF。検証用 [render.yaml](../render.yaml) は別管理し、mainのCI成功後に自動配置する（[CD手順](continuous-delivery.md)）。
- 本番専用Supabase Pro / Micro 1プロジェクトに、承認済みのDB構造と部門マスターだけを適用する。会員・活動は新規登録し、検証データは移行しない。
- 本番プロジェクトIDはユーザー指定に基づく。接続中のSupabaseプラグインには対象の読み取り権限がないため、クラウド設定は管理画面で確認する。
- 設定・配置の進捗は次節に記録する。公開受け入れは #29 / #11 に残る。
- Renderの管理者を2名に増やす場合のWorkspace Pro契約は別判断。アプリの会員数とは無関係。

## 1. リリースするコードを確定する

### 2026-12-08：取得済みドメインritsmceconomics.comへの訂正

[B24-03 / #107](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/107) で追跡する。12月4日に指定された `ritseconomics.com` は誤記で、取得済みドメインは `ritsmceconomics.com` と12月8日に訂正された。コード・設定例・Blueprint・Terraformを正しいドメインへ統一する。

12月8日の確認では、本体のHTTPS接続とトップ・ログイン画面の200応答、本番SupabaseのSite URL・callback設定が成功している。一方、最新mainの手動配置は `check:production` で失敗し、旧 `mceconomics.com` 向けコードが稼働中だった。正しいURLからのプロフィール保存はOrigin検証で403となり、画面は会員資格エラーを表示していた。会員状態やRLSの権限を増やしても、この不一致は直らない。Renderの `APP_ORIGIN=https://ritsmceconomics.com` は **Save only** で保存した。修正版のレビュー・マージ・本番再配置・実アカウントによる保存確認は未完了。

1. 本PRのレビュー・マージと、配置対象mainのCI成功・SHAを確認する。
2. 本番SupabaseのSite URLを `https://ritsmceconomics.com`、Redirect URLsを `https://ritsmceconomics.com/auth/callback` に変更し、旧ドメインの許可URLを除去する。
3. Render本番のCustom Domainsを `ritsmceconomics.com` と `www.ritsmceconomics.com`（本体へ転送）へ変更し、Environmentの `APP_ORIGIN=https://ritsmceconomics.com` を保存する。Auto Deploy・BlueprintのAuto SyncはOFFを維持する。
4. 新ドメインの権威DNS・管理サービスを確認してDNSを設定し、RenderのVerifyとHTTPS証明書の発行を確認する。旧ドメインの管理サービスと同じとは限らない。
5. Driveを利用する場合はGoogle CloudのリダイレクトURIも本書の新URLへ変更する。
6. 対象mainを本番設定で再ビルド・手動配置し、本人の招待・再設定・ログイン・ログアウトを確認する。旧URLのメールは必要に応じて再発行する。

新コードは旧ドメインの `APP_ORIGIN` を拒否する。先にコードだけを配置しても起動チェックで失敗するため、環境変数と配置コードを一致させる。今回の変更にDBマイグレーションは不要。

### 参考：2026-12-01時点の旧ドメイン設定記録

以下は `mceconomics.com` を使用していた時点の履歴であり、`ritsmceconomics.com` の設定完了を示すものではない。

- 管理画面で本番Supabase組織のProを確認。DBマイグレーション・3部門の登録はユーザーより手動適用完了の報告あり。SMTPも保存済み。実DBの履歴と実メール配送は今回再検証していない。
- SupabaseのSite URLを `https://mceconomics.com`、Redirect URLを `https://mceconomics.com/auth/callback` の1件へ変更し、旧URLを除去済み。
- Render本番サービスは作成済み。Custom Domainsは本体と `www.mceconomics.com`（本体へ転送）を登録し、旧ドメインを除去済み。
- Renderの `APP_ORIGIN=https://mceconomics.com` は **Save only** で保存済み。本番BlueprintのAuto SyncもOFFにした。
- 旧コードは旧ドメインのみを受け入れるため、修正版がmainへマージされるまでは再起動・再配置を行わない。保存した環境変数だけでは稼働中アプリの変更は完了しない。
- マージ後、mainのCI成功と対象SHAを確認し、[本番手動CD](continuous-delivery.md) またはRenderのManual DeployでそのSHAを再ビルド・配置する。Blueprintの同期は差分確認後に手動で行う。
- DNSのVerifyは未成功。現在の権威DNS側で本体のAを `216.24.57.1`、wwwのCNAMEを `machine-web-production.onrender.com` に設定し、Renderで両方の検証・証明書発行を確認する。メール用MX/TXTは保持する。
- 新URLで招待・再設定・ログイン・ログアウトを確認する。切り替え前のメールは旧URLを含む場合があるため、必要なら切り替え完了後に再発行する。

### リリース手順

1. PRをYoshiharu23・vetagevleのうち作成者以外がレビューし、[ローカル検証](local-verification.md)の結果を確認してmainへマージする。
2. 検証したmainのSHAを記録する。既存の未コミット変更・検証キーを含まない作業コピーを使用する。
3. ユーザー指定の本番プロジェクト `glvbcpbwtzwbbahjshwo` を対象とし、Pro契約・請求先・運用責任者・復旧窓口を確認する。既存の検証組織を一括でProへ変更しない。
4. 本番project refを確認して、承認済みマイグレーションの適用予定を確認・適用する。CLIはpackage-lockで固定したバージョンのhelpに従う。
5. [supabase/seed.sql](../supabase/seed.sql) の部門マスター3件だけを確認して初期登録する。`db:reset` / `db:seed` / `db:test` / `test:auth` / `access:local`を本番へ向けない。RLS・Storageの非公開設定も確認する。

DBマイグレーションをRenderのbuild/startへ入れない。アプリの再配置やロールバックでDBが変更されない構成とする。

## 2. Renderの環境変数

[.env.production.example](../.env.production.example) がキー一覧の正本。実値は本番サービスのEnvironmentへ登録し、Git・Issue・ログ・チャットへ貼らない。ローカルの `.env.local` へコピーしない。

| キー | 設定 |
| --- | --- |
| `NODE_VERSION` | `24`（npm 11、依存はnpm ciで固定） |
| `NODE_ENV` | `production`（Next.jsの実行モード） |
| `NEXT_PUBLIC_APP_ENV` | `production`（このアプリの環境区分） |
| `APP_ORIGIN` | `https://ritsmceconomics.com`。末尾スラッシュなし |
| `NEXT_PUBLIC_SUPABASE_PROJECT_REF` | `glvbcpbwtzwbbahjshwo`（ユーザー指定） |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://glvbcpbwtzwbbahjshwo.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 同じ本番プロジェクトの公開キー |
| `SUPABASE_SERVICE_ROLE_KEY` | 同じ本番プロジェクトのservice_role JWT、または対応するsb_secretキー。サーバー側のみ |
| `NEXT_TELEMETRY_DISABLED` | `1` |

`npm run check:production` をビルド前・起動前の両方で実行する。指定された本番以外のref、HTTPや別Origin、必須値欠落、管理キーの公開変数への混入、legacy JWTのrole/ref不一致を拒否し、秘密値は出力しない。

この検査はネットワークへ接続せず、JWTの署名・有効期限・失効、新形式のopaqueキーの所属プロジェクト、SMTP・DNS・DB構造を保証しない。実接続と本人の操作確認は別途必要。本番プロジェクトを移転する場合は公開refの許可値もPRで変更・検証する。

`NEXT_PUBLIC_*` はビルド時に固定される。変更後は **Save, rebuild, and deploy** を使う。既存ビルドを再利用する **Save and deploy** だけでは接続先が変わらない。検証のビルド成果物を本番へ流用しない。

## 3. 問い合わせとDrive

### Slack DM案内

本番でも既存のSlack DM方式を使用できる。公開する窓口を確認し、`CONTACT_SLACK_DM_ENABLED=1` と `CONTACT_SLACK_INVITE_URL` / `CONTACT_SLACK_TEAM_ID` / `CONTACT_SLACK_DM_USER_ID` を設定する。担当者氏名は表示しない。無効時は「窓口準備中」となる。設定例のダミーリンクを公開しない。

`CONTACT_LOCAL_ENABLED` / `CONTACT_STAGING_ENABLED` / `CONTACT_SLACK_ENABLED` / `CONTACT_SLACK_DELIVERY_ENABLED` は未設定または `0` にする。本番チェックは検証専用の自動受付・通知の有効化を拒否する。DM案内にBot Tokenや追加workerは不要。

### Google Drive

接続を後回しにする場合は `GOOGLE_DRIVE_*` の5項目をすべて未設定にする。利用時はclient ID・client secret・state秘密値・共有ドライブID・フォルダーIDをすべて設定する。対象は運用担当と照合する。

Google Cloudの承認済みリダイレクトURIを `https://ritsmceconomics.com/api/google-drive/callback` とする。state秘密値は本番専用に32バイト以上の暗号学的乱数をbase64形式で生成し、client secretや検証用の値を流用しない。本番管理者がサイトから再接続し、資料の取得・閲覧権限を確認する。

## 4. 本番用Supabase Auth

| 設定 | 値 |
| --- | --- |
| Site URL | `https://ritsmceconomics.com` |
| Redirect URLs | `https://ritsmceconomics.com/auth/callback` |
| Emailプロバイダー | 有効 |
| 一般の自己登録・匿名登録 | 現在の招待制に合わせて無効 |
| 最小パスワード長 | 12 |
| Custom SMTP | 本番のBrevo送信設定を登録 |

Pro契約だけでは会員向けSMTPは設定されない。送信元ドメインの認証・配送を確認する。ドメイン取得だけではメールボックスは作られない。

招待・再設定には [invite-staging.html](../supabase/templates/invite-staging.html) / [recovery-staging.html](../supabase/templates/recovery-staging.html) の内容を確認して使用できる。ファイル名にstagingを含むがURLは `{{ .SiteURL }}` から生成するため、上の本番Site URLを設定する。GETではトークンを消費せず、確認ボタンのPOSTで検証する既存方式を維持する。クラウド設定はローカルの `supabase/config.toml` から自動反映されない。

## 5. Renderで新規本番サービスを作る

新規Blueprintのパスに **render.production.yaml** を指定する。既存の検証Blueprintのパスを置き換えない。手動作成の場合も次の設定と一致させる。

| 項目 | 値 |
| --- | --- |
| Name | `machine-web-production` |
| Runtime / Region / Branch | Node / Singapore / main |
| Compute / 台数 | `0.5c-512mb` / 1 |
| Auto Deploy | Off |
| Build Command | `npm ci --include=dev && npm run check:production && npm run build` |
| Start Command | `npm run check:production && npm run start -- --hostname 0.0.0.0 --port $PORT` |
| Health Check Path | `/login` |
| Custom Domain | `ritsmceconomics.com` |

料金・作成先を確認して作成する。作成操作で初回のbuild/deployと課金が開始される。Auto DeployがOffでも初回配置は行われる。Blueprintの同期操作も配置を伴うことがあるため、設定変更時は差分を確認する。DB・disk・workerはこのBlueprintには追加していない。

Blueprintの **Auto SyncもOFF** にする。サービスのAuto Deployとは別設定なので、両方を確認する。

`sync: false` は初回作成時に値を入力するための指定で、既存サービスでは後からEnvironmentへ登録する。Blueprintに書かれていない既存の変数は同期時に消えない。検証用Environment Groupを接続しない。

## 6. DNSとHTTPS

Renderへドメインを追加してから、現在の権威DNSを確認し、その管理サービスのDNS編集画面でドメイン本体のAレコードをRender指定IPv4へ、wwwのCNAMEを本番のonrender.comホストへ設定する。12月8日にユーザーからさくらのDNS設定画面が提示され、本体のHTTPS応答を確認した。追加変更時も対象ドメインと権威DNSを確認する。対象ホストの競合するAAAAレコードを確認し、メール用MX/TXTは保持する。RenderのVerifyと証明書の発行完了を確認する。

認証・プロフィール更新の許可Originは `https://ritsmceconomics.com` のみ。wwwはRenderで本体へ転送する。onrender.comや検証URLで本番の認証操作を試さない。`/login`の200だけではDB疎通・ログインの成功とは扱わない。

## 7. 公開前・再配置・戻し方

- 認証メール受信、別ブラウザーでの招待受諾、パスワード再設定、ログイン・ログアウトを本人アカウントで確認する。
- 一般会員と運用担当のアクセス範囲、表示名・大学等の基本情報の保存と再読み込み後の保持、プロフィール写真の保存・再表示、活動・出席・取消、資料検索、必要なら実Driveを確認する。
- 本番への保存と検証への非影響を確認する。一般会員・運用権限は本人と範囲を確認して設定する。
- 公開画面に検証の全体noindexが付いていないこと、会員画面/APIは従来のnoindex・no-store・認可を維持することを確認する。
- mainのSHA、DB適用履歴、配置ID、確認日時（JST）、担当者、結果、戻し先を記録する。
- 以後の配置はDBの互換性を確認し、確認済みmainのコミットを手動配置する。失敗時は前の**本番用設定でビルドした**安定版へ戻す。検証ビルドやproduction未対応版を戻し先にしない。
- 本番初回には戻し先がない。未公開のまま修正し、DBをresetして復旧しない。DB変更の巻き戻し・復元は別の承認済み手順で行う。
- バックアップ復元、費用監視、障害連絡先、年度交代、実会員の受け入れ完了は #29 / #23 / #11 で追跡する。

## 自動検証

`npm run test:unit`で本番の正常・拒否設定と既存環境の回帰を確認する。`npm run test:production`は公開refと架空キーのSupabase設定をビルド・起動の双方へ渡し、PCとスマートフォンで公開画面、Slack DM窓口、未認証の拒否、認証画面のno-store/noindex、GETでのトークン非消費を確認する。ローカルOriginからの再設定送信は拒否されるため、メールは送らない。実会員のログイン・写真・出席は本番受け入れで別に確認する。

このコマンドは `.next` をテスト設定で作り直す。検証後の開発・配置では対象環境の設定で必ず再ビルドする。

## 公式資料

- [Render Blueprint](https://render.com/docs/blueprint-spec)
- [Render環境変数](https://render.com/docs/configure-environment-variables)
- [Render DNS](https://render.com/docs/configure-other-dns)
- [さくらのゾーン編集](https://help.sakura.ad.jp/domain/2302/)
- [Supabase Auth URL](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
