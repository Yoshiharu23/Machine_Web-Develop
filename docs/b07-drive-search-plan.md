# B07 Google Drive資料検索・閲覧 計画と進捗

更新日：2026-10-09

## B07の完了状態

多形式のGoogle Drive資料を、本文抽出に依存せずメタデータで検索できる実用範囲まで実装したため、B07の開発を完了とする。本文検索、多形式の本文抽出、AI検索は将来の別Issueで扱う。

## 1. 現在の方針

まずはDatabricksを使わず、会員がサイト上の資料一覧からGoogle Driveの資料を安全に開ける最小構成を完成させる。

資料本文はアプリケーションで直接配信せず、認可確認後にGoogle Driveへ遷移させる。検索は資料名・拡張子・MIMEタイプ・フォルダ階層・更新日時などのメタデータ検索を第一段階とする。PDF、PowerPoint、Googleスライド、Word、Googleドキュメント、Excelなど多形式の本文抽出は形式差と保守負荷が大きいため、必須要件にはしない。

### システムの役割

- **Supabase**：会員認証、会員資格、資料メタデータ、資料状態、部門・機密ACL
- **Google Drive**：資料本体とDrive側の閲覧権限
- **Next.js**：資料一覧、検索画面、認可付きDriveリンク
- **Databricks**：使用しない

## 2. 現在の実装範囲

### 2.1 資料一覧・閲覧

- 会員向け資料一覧を表示
- タイトル、説明、カテゴリ、年度、タグを表示
- 資料詳細画面を表示
- 一覧と詳細から「Driveで開く（新しいタブ）」を表示
- `/api/materials/[id]/source`を経由してDriveへ遷移
- 遷移前にログイン、会員資格、資料状態、ACLを再確認
- アプリ側でDrive本文をプロキシ配信しない
- Google Drive URLのファイルID抽出とPDFプレビューURL生成を共通ヘルパーに集約
- OAuth接続開始、コールバック、共有ドライブ一覧取得APIを追加
- OAuth state検証とHttpOnlyアクセストークンCookieを使用
- 資料ライブラリにOAuth接続と共有ドライブ一覧の検証UIを追加
- 対象フォルダ配下のサブフォルダを再帰探索
- 大量ファイルに備えて1ページ1,000件、サブフォルダは最大8件ずつ並列取得
- 大量データ取得はジョブ化し、開始API・進捗確認・完了結果取得を分離
- 取得済みのDriveメタデータはSupabaseへ保存し、通常操作ではキャッシュを再利用
- Drive側の変更を反映する場合だけ「Driveを再同期」を実行
- 検索時はSupabaseのキャッシュを名前・MIMEタイプで絞り込み、Drive全体を取得しない
- PDF、PowerPoint・Googleスライド、Word・Googleドキュメント、Excel・Googleスプレッドシートの形式フィルターを提供
- PDF、PowerPoint、Googleドキュメント、Word、Excelなどの多形式資料を、本文抽出なしでもファイル属性から検索できる方針に変更

### 2.2 現在の資料検索

資料検索の**検証版**は実装済みである。

- 会員向け自然文検索フォーム
- `GET /api/material-search?q=...`検索API
- Supabaseの`material_chunks`を対象にした語句検索
- `ready`かつ確認済みで、会員に閲覧権限がある資料だけを返す
- `pending`、非表示、ACL未許可の資料を除外
- 該当チャンクのページ番号・見出し・本文を表示
- 検証用の短縮要約を表示
- 結果から資料ID経由でDriveへ遷移

ただし、この検索はGoogle Driveを直接探索するものではない。現在は、Supabaseへ登録済みの資料本文チャンクを検索している。

### 2.3 本文検索のデータ基盤

- `material_contents`：資料本文の取り込み状態
- `material_chunks`：本文をページ・見出し付きに分割した検索単位
- `search_material_content`：認可済み資料を対象にした検索RPC
- `list_searchable_materials`：検索可能資料の一覧RPC
- 本文テーブルへの直接参照を制限する権限制御

## 3. 検索の現在地

| 機能 | 状態 | 内容 |
|---|---|---|
| 資料メタデータ検索 | 完了 | ファイル名・MIMEタイプ・形式フィルターでSupabaseキャッシュを検索 |
| 本文キーワード検索 | 保留 | 多形式の本文抽出品質と運用負荷を評価後、対応形式を限定して段階導入 |
| Google Drive直接検索 | 未実装 | Drive APIによるファイル探索は未接続 |
| 通常の文字列検索 | 実装済み | 資料メタデータと取得済みDriveファイルを対象に検索 |
| AI要約 | 検証版のみ | 検索チャンクを使った短縮表示 |
| Driveリンク表示 | 実装済み | 認可付きAPI経由でDriveへ遷移 |
| Drive本文のサイト内表示 | 対象外 | Drive側で閲覧する方針 |

## 4. 実装済みファイルと主な役割

- `src/app/(member)/app/materials/page.tsx`
  - 資料一覧、メタデータ検索、本文検索結果、Driveリンクを表示
- `src/app/(member)/app/materials/[id]/page.tsx`
  - 資料詳細とDrive遷移を表示
- `src/app/api/material-search/route.ts`
  - 会員向け本文検索API
- `src/lib/auth/material-search.ts`
  - 検索時の会員認証・資料認可・結果整形
- `src/lib/auth/material-library.ts`
  - 閲覧可能な資料一覧・詳細の取得
- `src/app/api/materials/[id]/source/route.ts`
  - 認可後に保存済みの資料URLへリダイレクト
- `supabase/migrations/20261006000000_material_search_foundation.sql`
  - 本文、チャンク、検索RPC、検索権限制御

## 5. 検証済みの内容

以下はローカル環境で検証済みである。

- `npm run db:reset`：成功
- `npm run db:test`：39件成功
- `npm run test:unit`：46件成功
- `npm run test:e2e`：22件成功
- `npm run typecheck`：成功
- `npm run lint`：成功
- `npm run build`：成功
- `npm run check:docs`：成功

検証用seedには架空の会員、資料、本文チャンクを使用している。実際のGoogle Drive資料を自動取得して検証したものではない。

## 6. 未実装・保留事項

### 6.1 Google Drive連携

- Google CloudプロジェクトとDrive APIの準備
- OAuthまたはサービスアカウントの認証方式決定
- 対象共有ドライブ・フォルダの決定
- Driveファイル一覧の自動取得
- DriveファイルIDとSupabase資料IDの紐付け
- Driveの更新日時、版、削除状態の同期
- PDF、Office、Googleドキュメントなど対象形式の決定
- Drive本文の取得とチャンク化（多形式対応の方式・対象形式が確定するまで保留）
- Drive側権限とSupabase ACLの同期
- API障害、重複、リンク切れ、レート制限への対応

### 6.2 OAuth接続の現在地

- `GET /api/google-drive/connect`：会員認証後にGoogle OAuthへ遷移
- `GET /api/google-drive/callback`：state検証後に認可コードをアクセストークンへ交換
- `GET /api/google-drive/files`：会員認証とHttpOnly Cookieを確認して共有ドライブ一覧を取得
- `POST /api/google-drive/files`：一覧取得ジョブを開始し、ジョブIDを返す
- `GET /api/google-drive/files?jobId=...`：一覧取得ジョブの進捗または完了結果を返す
- `GET /api/google-drive/files?q=...`：保存済みキャッシュだけを検索し、該当資料を最大50件返す

Drive一覧キャッシュの検索はログイン中の会員セッションで行う。初回同期でキャッシュを書き込む処理だけがサーバー専用の`SUPABASE_SERVICE_ROLE_KEY`を使用する。この値はブラウザーへ返さず、`.env.local`やホスティング環境のサーバー側環境変数だけに設定する。未設定またはマイグレーション未適用の場合もDrive取得自体は完了するが、永続キャッシュは作成されないため、設定後に「Driveを再同期」を実行する。
- `GOOGLE_DRIVE_CLIENT_ID`、`GOOGLE_DRIVE_CLIENT_SECRET`、共有ドライブID、対象フォルダIDをサーバー環境変数で使用

現在はローカル接続確認の最小実装であり、リフレッシュトークンの永続保管、複数管理者、失効処理、Supabaseへの自動同期は未実装である。資料ライブラリの検証UIから接続と一覧取得を確認できる。

### 6.3 リファクタリング後に追加する接続境界

- Google DriveのファイルIDを資料メタデータと別管理できる同期処理
- Drive APIクライアントをサーバー専用モジュールとして追加
- URLからの直接参照と、Drive APIで取得したメタデータを同じ資料モデルへ変換
- 取得・同期処理と会員向け表示・認可処理を分離
- Google Drive以外の外部URLを新規登録しない運用への移行

### 6.4 通常の検索

- 資料タイトル、説明、タグの文字列検索
- 取得済みDriveファイルのファイル名・MIMEタイプ検索
- 空結果と入力長の検証
- AI、embedding、Databricksは使用しない

## 7. 今後の実装フェーズ

### フェーズ1：最小閲覧構成の確定

1. Google Driveのテスト資料URLをSupabaseへ登録する。
2. 会員が資料一覧からDriveを開けることを確認する。
3. 未ログイン、資格停止、ACL未許可、資料非表示で遷移できないことを確認する。
4. Drive側でログインや閲覧権限が必要な場合の画面表示を確認する。
5. Google Drive URLのホスト・形式検証を強化する。

### フェーズ2：Driveメタデータ同期

1. 対象共有ドライブとフォルダを決定する。
2. 認証方式と秘密情報の保管方法を決定する。
3. サーバー専用Drive API境界で共有ドライブのファイル一覧を取得する。
4. ファイルID、タイトル、URL、更新日時、MIMEタイプをSupabaseへ同期する。
5. 重複、削除、リンク切れ、同期失敗を扱う。

ファイル一覧取得のAPI境界、ページング、サブフォルダ再帰探索、応答変換、資料同期候補への変換、OAuth接続の最小フローは実装済み。ただし、Supabaseへの同期処理は未実装である。

ここが、現在の最小構成からGoogle Drive API実接続へ進む境界である。次に必要なのは、Google Cloud側の認証情報と対象共有ドライブを確定したうえで、同期候補をSupabaseへ登録・更新する処理である。

### フェーズ3：本文検索の実データ化

1. 対象ファイルから本文を取得する。
2. PDF・Office・Googleドキュメントの変換方式を決める。
3. ページ・見出しを保持してチャンク化する。
4. 既存のACL付き検索RPCへ登録する。
5. 実Drive資料で検索結果とDriveリンクの対応を確認する。

### フェーズ4：AI検索・要約

1. キーワード検索と意味検索の併用方式を決定する。
2. AIへ渡す資料範囲をACLで制限する。
3. 検索結果、要約、根拠箇所、Driveリンクを統合する。
4. ユーザーの検索プロンプトをサーバー側からAIへ送信する。
5. 実データ、空結果、障害、権限変更を検証する。

## 8. 完了条件

### 現在の最小構成

- 会員がサイト上で資料一覧を検索できる
- 会員が許可された資料だけを表示できる
- 一覧・詳細からDriveを安全に開ける
- 資格停止・ACL変更・資料非表示が遷移に反映される
- アプリがDrive本文を直接配信しない

### 最終的な検索システム

- Drive内の対象資料が自動同期される
- 実Drive本文を検索できる
- 自然文による意味検索ができる
- AIが要約と根拠箇所を返す
- 結果から元資料のDriveリンクを開ける
- 検索対象と結果がSupabase ACLに従う
- Drive・検索基盤・AIの障害を利用者へ明示できる

## 9. 設定とセキュリティ

現在の最小構成では、実Google APIやDatabricksの認証情報は不要である。Drive API一覧取得を有効化する場合だけ、次のサーバー環境変数を設定する。

```dotenv
GOOGLE_DRIVE_ACCESS_TOKEN=
GOOGLE_DRIVE_SHARED_DRIVE_ID=
GOOGLE_DRIVE_FOLDER_ID=
GOOGLE_DRIVE_OAUTH_STATE_SECRET=
```

OAuth接続を使う場合は、次の設定も必要である。

```dotenv
GOOGLE_DRIVE_CLIENT_ID=
GOOGLE_DRIVE_CLIENT_SECRET=
APP_ORIGIN=http://localhost:3000
```

`GOOGLE_DRIVE_OAUTH_STATE_SECRET`は十分に長いランダム値を設定する。未設定時はクライアントシークレットをstate署名に利用する。`GOOGLE_DRIVE_ACCESS_TOKEN`は暫定的なサーバー接続用設定として残しているが、OAuth接続時はHttpOnly Cookieのトークンを優先する。運用環境ではOAuthトークン更新・保管方式を別途決定する。

将来外部サービスへ接続する場合は、以下を守る。

- OAuth client secret、サービスアカウント鍵、API tokenをGitへコミットしない
- `NEXT_PUBLIC_*`へ秘密情報を設定しない
- ブラウザからGoogle Drive APIやDatabricksへ直接接続しない
- 外部検索結果をそのまま信頼せず、Supabase ACLで再照合する
- Driveリンクへの遷移時にもアプリ側で再認可する

## 10. ローカルGoogle Drive設定手順

この手順は、Windowsのローカル開発環境でGoogle Drive OAuth接続、Driveメタデータ同期、通常検索を確認するためのものである。秘密値はこの文書やGitへ記載しない。

### 10.1 前提

- Docker Desktopが起動している
- Node.js 24系、npm 11系が利用できる
- Google CloudでDrive APIが有効になっている
- OAuth同意画面に使用するGoogleアカウントが登録されている
- OAuthクライアントのリダイレクトURIに `http://localhost:3000/api/google-drive/callback` が登録されている
- 共有ドライブと対象フォルダへのGoogleアカウントのアクセス権がある

### 10.2 ローカルSupabaseを起動してマイグレーションを適用する

プロジェクトルートで実行する。

```powershell
npm ci
npm run db:start
npx --no-install supabase migration up --local
npx --no-install supabase migration list --local
```

`20261008000000_google_drive_listing_cache.sql` が適用済みであることを確認する。ローカルDBを初期化してよい場合だけ `npm run db:reset` を使用する。`db:reset` は既存のローカルデータを削除する。

### 10.3 `.env.local`を設定する

`npm run db:env` はローカルSupabaseの公開URLと公開キーを設定する。既存のGoogle Drive設定や秘密値を保持するため、設定済みの `.env.local` を退避・削除してから実行しない。

```powershell
npm run db:env
```

次の項目を `.env.local` に設定する。値は実際のキーやIDに置き換える。

```dotenv
NEXT_PUBLIC_APP_ENV=local
APP_ORIGIN=http://localhost:3000
GOOGLE_DRIVE_CLIENT_ID=OAuthクライアントID
GOOGLE_DRIVE_CLIENT_SECRET=OAuthクライアントシークレット
GOOGLE_DRIVE_OAUTH_STATE_SECRET=十分に長いランダム文字列
GOOGLE_DRIVE_SHARED_DRIVE_ID=共有ドライブID本体
GOOGLE_DRIVE_FOLDER_ID=対象フォルダID本体
SUPABASE_SERVICE_ROLE_KEY=ローカルSupabaseのservice_roleキー
```

共有ドライブIDと対象フォルダIDはURL全体ではなくIDだけを設定する。たとえば `?hl=ja` のようなURLクエリは付けない。

ローカルの `service_role` キーは次のコマンドで確認する。出力をチャット、Issue、Gitへ貼り付けない。

```powershell
npx --no-install supabase status
```

`SUPABASE_SERVICE_ROLE_KEY` は初回・再同期時のキャッシュ書き込みにだけ使う。検索時はログイン中のSupabaseセッションとRLSを使う。`NEXT_PUBLIC_` を付けてはならない。

### 10.4 アプリを起動してGoogle Driveへ接続する

`.env.local`を変更した後はNext.jsを再起動する。

```powershell
npm run dev
```

次の順で操作する。

1. `http://localhost:3000/login` で有効会員としてログインする
2. `http://localhost:3000/app/materials` を開く
3. **Google Driveに接続**を押す
4. Google OAuthで対象アカウントを選び、アクセスを許可する
5. `drive=connected` で資料画面へ戻ることを確認する

OAuthアクセストークンはHttpOnly Cookieに保存し、ブラウザー画面へ表示しない。

### 10.5 Drive資料を同期して検索する

資料画面の **資料を再同期** を押す。同期中はジョブの進捗を表示し、完了後にメタデータが `google_drive_listing_files` へ保存される。

同期完了後、資料名の一部または `pdf` などのMIMEタイプを入力して検索する。検索時にDrive全体を再取得せず、Supabaseのキャッシュから最大50件を返す。

検索結果が0件の場合は、次を順に確認する。

1. 同期完了メッセージに取得件数が表示されているか
2. `http://127.0.0.1:54323` のStudioで `google_drive_listing_files` に行があるか
3. `.env.local` の共有ドライブID・対象フォルダIDに `?hl=ja` などが付いていないか
4. マイグレーション一覧で `20261008000000` が適用済みか
5. Next.jsを再起動して環境変数を再読み込みしたか

### 10.6 現在の進捗

- OAuth接続、共有ドライブへのアクセス、再帰的なサブフォルダ探索を実装済み
- 大量データ向けのバックグラウンド同期ジョブを実装済み
- `google_drive_listing_files` へのメタデータキャッシュとRLSを実装済み
- キャッシュ検索をファイル名・MIMEタイプで実装済み
- 検索画面に **資料を再同期** ボタンと進捗表示を追加済み
- AI検索・Databricks検索は現行のDriveメタデータ検索経路では使用しない
- 将来課題：Drive本文の取り込み、本文チャンク化、本文検索、リフレッシュトークンの永続保管

## 11. B07完了後の扱い

B07では、Google Driveの多形式資料を同期し、ログイン済み会員がファイル名・MIMEタイプ・形式で検索してDriveで開くところまでを完了範囲とする。本文検索を必要とする場合は、対象形式、抽出品質、保存容量、更新検知、権限境界を定義した別Issueを作成してから着手する。
