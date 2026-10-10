# GitHub Actions CI

ワークフロー：[CI](../.github/workflows/ci.yml)。実行一覧は [GitHub Actions](https://github.com/Yoshiharu23/Machine_Web-Develop/actions/workflows/ci.yml)。

## 実行タイミング

- main向けのPull Request作成・更新・再オープン。
- mainまたはfeature/配下のブランチへのpush。作業ブランチの命名規則は[開発の進め方](../CONTRIBUTING.md)を参照。
- mainに取り込まれた後は手動実行も可能。

GitHub Actionsは有効で、CI導入PR #26はmainへマージ済み。B01でアプリを追加したため、Application checksも実行する。

## 現在のチェック

- Markdownの相対ファイルリンク、行末空白、コードブロックの閉じ忘れ。
- GitHubのworkflowとIssueテンプレートのYAML構文。
- 最終ジョブ `CI result` による文書・アプリ・Supabaseジョブの成功確認。

外部URLの到達性、Markdownの見出しアンカー、YAMLの全GitHub仕様まではローカルチェック対象にしない。workflowの受理と実行はGitHub上でも確認する。

## アプリのチェック

ルートのpackage.jsonを検出し、Application checksも必須で実行する。

1. package-lock.jsonと必須scriptの存在を確認。
2. `npm ci`。
3. `npm run typecheck`。
4. `npm run lint`。
5. `npm run build`。
6. PlaywrightのChromiumとOS依存をインストール。
7. `npm run test:ci`（設定の単体テスト後、本番ビルドを起動しPC・スマートフォンの画面・導線を検証して終了）。

scriptの不足を `--if-present` で成功扱いにしない。アプリ検証が失敗した場合は最終ジョブも失敗する。以前のアプリ未作成時のスキップ分岐は残しているが、B01以降は適用されない。

Node.jsは [.node-version](../.node-version) の24系に揃える。公式Actionは確認したリリースのコミットSHAに固定する。依存更新時はCIの成功も確認する。

## 権限と環境

CIのGitHubトークンは `contents: read` のみ。デプロイ、マージ、Issue・Projects更新は行わない。本番Supabaseの管理用キーやDrive・Slackの秘密値をこのCIに渡さない。

公開画面のチェックはDB接続なしでも実行できる。B03で追加した`Supabase checks`は独立したUbuntuランナーのDocker上でSupabaseを起動し、空DBへのSQL適用・架空ユーザー作成・Auth/DB/RLS検証・再seedの再現確認を行う。さらにローカル公開設定で本番ビルドし、`test:auth` でログイン・招待・再設定・期限切れ・再送・メール送信失敗・セッション更新・API認可をPC/スマートフォンで検証する。B05では部門・運用の導線、権限回収後の画面、所属未設定、404、キーボード操作も検証する。テスト中にローカルメールコンテナの停止とRESTコンテナの一時停止・停止で、配送失敗・読み込み待ち・障害表示・再試行を再現し、finallyで復帰する。認証のtrace・スクリーンショット・動画は保存しない。最後に必ずローカルスタックを停止する。

Supabase CLIとSDKはnpmのロックファイルで固定する。クラウドのSupabaseプロジェクトや本番秘密値を使わない。ローカル管理用キーはCLIの状態からテストプロセス内へ取得し、CIログや成果物へ出力しない。`Supabase checks`に失敗した場合も`CI result`は失敗する。詳しくは[開発用Supabase](supabase-development.md)を参照。

## 手元での確認

```bash
node scripts/check-project.mjs
ruby -e 'require "yaml"; Dir.glob(".github/**/*.{yml,yaml}").each { |path| YAML.parse_file(path) }'
```

`node scripts/check-app-scripts.mjs` と上記のnpmコマンドも実行する。初回のブラウザ取得とテストの前提は[開発手順](development.md)を参照する。

GitHubのプラン制約により、CI resultの成功をブランチ保護で強制する設定は未導入。PR作成者以外の開発者が原則レビューし、Yoshiharu23がPR上でCI成功を確認してからマージする。

B06では資料の制約・RLS・論理削除/復元をDBテストに含め、`db:test:rollback`で逆DDL・再適用をトランザクション内で検証する。最後にROLLBACKし、前後の資料・会員・ACL・監査のデータ指紋が同じことを確認する。手順は[資料メタデータ・分類](material-metadata.md)。

B07では担当資料のCRUD・原子的な保存・二重送信・同時編集・確認待ちの閲覧拒否・監査保護をDBで、登録から復元と通信エラー後の再送をPC/スマートフォンで検証する。切り戻し検証はB06/B07両方を対象とする。Driveへの実接続・アップロード・共有権限の検証は未実施であり、CI成功だけではB07全体の完了を意味しない。

B08ではSECURITY INVOKER検索のRLS・件数・ページ分割、日本語の複合検索、URLとキャッシュからの漏えい防止を追加検証する。ブラウザテストの外部プレビューは模擬応答で実行し、実際のDrive・YouTube・Colabへ接続しない。切り戻し検証はB06/B07/B08と本文検索基盤を含む。資料テーブルを参照する本文・取り込み状態を先に切り戻し、再適用後のRLS・外部キー・検索関数・直接閲覧禁止と、ROLLBACK後のデータ保持を確認する。

PR #79のDrive資料検索画面では、日本語・形式指定・空結果・条件クリア・通信失敗後の再試行・同期進捗をPC/スマートフォンで検証する。外部接続が必要な一覧と同期APIの応答はブラウザ側で模擬し、未認証の拒否とDrive未接続時の案内は実際のアプリAPIで確認する。従来のメタデータ検索・ページ分割・閲覧許可回収はDB統合テストで引き続き確認する。
