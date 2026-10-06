# B07 Drive資料検索システム 計画・進捗

更新日：2026-10-06

## 1. 目的

Google Workspace共有ドライブに保存された資料を、会員が自然文で探せるようにする。検索結果では資料の概要と根拠箇所を示し、本文の閲覧はアプリ内で配信せず、権限確認済みのGoogle Driveリンクへ遷移させる。

この構成では、次の役割を分離する。

- **Supabase**：会員認証、会員資格、資料メタデータ、部門・機密ACL、検索前後の認可
- **Google Drive**：資料本体と最終的なファイル閲覧権限
- **Databricks / Mosaic AI**：本文取り込み、embedding、AI Search、将来の要約生成
- **Next.js**：検索画面、検索API、Driveリンクへの安全な遷移

## 2. 採用方針

### 段階導入

いきなり実Driveや外部AIへ接続せず、まず架空データで認可・検索・要約・リンク遷移を検証する。その後、Databricksの検索アダプターとGoogle Drive Connectorへ差し替える。

### 本文の扱い

アプリはDrive本文のプロキシや永続的な本文配信を行わない。検索結果には、資料タイトル、要約、該当箇所、ページ・見出し、`/api/materials/<id>/source`経由のDriveリンクだけを表示する。

### 認可

1. Supabaseでログイン状態、会員資格、資料状態、部門・機密ACLを確認する。
2. 検索対象の資料IDをSupabase側で確定する。
3. その資料ID一覧だけをDatabricksへ送る。
4. Databricksの応答をSupabaseの許可済みIDと再照合する。
5. Driveリンクへの遷移時にもアプリ側で再認可する。

DatabricksやDriveの応答だけを信頼して検索結果を返さない。

## 3. 実装済み

### データ基盤

- `material_contents`：資料本文の取り込み状態を管理
- `material_chunks`：本文をページ・見出し付きの検索単位へ分割
- `search_material_content`：認可済み資料だけを対象にした語句検索RPC
- `list_searchable_materials`：Databricksへ渡す検索可能資料カタログ
- 会員から本文テーブルを直接参照できない権限制御

### 最小検証版

- ログイン会員向けの自然文検索フォーム
- `/api/material-search?q=...` 検索API
- `ready`、確認済み、閲覧権限ありの資料だけを返す検索
- `pending`、非表示、機密ACL未許可の資料を除外
- 架空資料3件を使ったローカルseed
- 根拠チャンクから生成する検証用短縮要約
- 資料タイトル、要約、該当箇所、ページ、見出しの表示
- 資料ID経由で安全にDriveへ遷移するリンク

### Databricks切り替え

`MATERIAL_SEARCH_PROVIDER`で検索プロバイダーを切り替える。

| 設定 | 動作 |
|---|---|
| `fake` | Supabaseの架空本文を使った語句検索と検証用要約 |
| `databricks` | Supabaseで許可した資料IDをDatabricksへ送り、応答を再照合 |

Databricks設定時に接続情報が不足している場合や通信・応答形式に問題がある場合は503を返し、Fakeへ黙ってフォールバックしない。トークンはサーバー環境変数だけで管理し、ブラウザへ返さない。

### テスト・検証済み

- `npm run typecheck`：成功
- `npm run lint`：成功
- `npm run build`：成功
- `npm run test:unit`：27件成功
- `npm run check:docs`：成功
- Databricks応答に含まれる未許可資料IDの除外テスト：成功

Docker Desktop / ローカルSupabaseが起動できないため、DB統合テストは未実行。

## 4. 未完了

### Google Drive実接続

- 共有ドライブの管理者・対象フォルダ・認証方式の確定
- サービスアカウントまたはOAuthの採用判断
- Driveファイル一覧取得、選択、アップロード
- DriveファイルIDとSupabase資料IDの紐付け
- PDF・Office・Googleドキュメントなど対象形式の確定
- Drive共有権限とSupabase ACLの同期
- 元Driveリンクへの直接アクセス確認
- 退任、担当変更、機密許可変更時の権限反映
- Drive APIとDBの片方だけ成功した場合の再試行・補償
- 容量、ファイル種類、重複、レート制限への対応

### Databricks実接続

- Databricks Workspace、Google Drive Connector、認証方式の確定
- AI Search endpointの実URL・認証仕様の確定
- 実際の検索応答をアプリ内契約へ変換するAdapterの作成
- embedding対象、インデックス更新頻度、削除反映の設計
- Mosaic AIの要約モデル、プロンプト、費用上限の確定
- 検索・要約のタイムアウト、リトライ、監視、ログ保持期間の確定
- Databricks障害時の503表示と復旧手順のE2E確認

現在のDatabricks応答契約は検証用の暫定形式である。

```json
{
  "items": [
    {
      "material_id": "資料ID",
      "score": 0.9,
      "summary": "要約",
      "matches": []
    }
  ]
}
```

## 5. 次の実装計画

### フェーズ1：環境・契約の確定

1. 共有ドライブ管理者から対象ドライブ、フォルダ、認証方式、閲覧権限の回答を得る。
2. Databricks Workspace、AI Search、Google Drive Connectorの利用可否を確認する。
3. 実APIの認証・リクエスト・レスポンス・エラー形式を確定する。
4. 検索対象形式、更新頻度、費用上限、ログ保持期間を決める。

### フェーズ2：Drive取り込み

1. Driveファイル一覧とSupabase資料メタデータを同期する。
2. ファイルID、版、更新日時、削除状態を保存する。
3. 対象形式を本文・ページ・見出しのチャンクへ変換する。
4. 取り込み失敗を記録し、再試行・補償可能にする。

### フェーズ3：Databricks検索

1. 確定したAPI契約に合わせてDatabricks Adapterを更新する。
2. Supabase ACLとDatabricks検索結果の二重フィルタを維持する。
3. semantic search、キーワード検索、スコア閾値、ページングを検証する。
4. 要約の根拠チャンクとDriveリンクの対応を確認する。

### フェーズ4：実環境検証

1. 機密・部門限定・確認待ち・非表示資料で認可テストを行う。
2. Drive側の権限変更とSupabase側の権限変更をそれぞれ検証する。
3. Databricks停止、タイムアウト、形式不正、空結果を検証する。
4. 検索結果からDrive本文を開けることを確認する。
5. 秘密情報がブラウザ、ログ、レスポンスに漏れないことを確認する。

## 6. 完了条件

- 会員が自然文で検索できる。
- Supabaseで閲覧を許可された資料だけが表示される。
- Databricksの未許可資料IDが結果へ混入しない。
- 結果に要約、根拠箇所、資料情報、Driveリンクが表示される。
- 本文はアプリから直接配信されず、Driveで閲覧できる。
- Driveの権限変更・資料非表示・会員資格変更が検索とリンク遷移へ反映される。
- Databricks障害時にFakeへ自動フォールバックせず、利用者へ検索 unavailable を返す。
- 実Drive、Databricks、Supabase統合テストが成功する。

## 7. 設定項目

`.env.local` のサーバー側設定でのみ指定する。

```dotenv
MATERIAL_SEARCH_PROVIDER=fake
DATABRICKS_SEARCH_ENDPOINT=
DATABRICKS_TOKEN=
```

`DATABRICKS_TOKEN`はコミットせず、`NEXT_PUBLIC_*`にも設定しない。実接続を有効化する場合は、ステージング環境で疎通・認可・秘密情報非漏えいを確認してから共有環境へ反映する。
