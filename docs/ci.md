# GitHub Actions CI

ワークフロー：[CI](../.github/workflows/ci.yml)。実行一覧は [GitHub Actions](https://github.com/Yoshiharu23/Machine_Web-Develop/actions/workflows/ci.yml)。

## 一時停止中の運用（2026-10-21）

ユーザーの方針により、自動CIを一時停止する。GitHub側のCIワークフローは無効化し、このファイルでは`pull_request`・`push`トリガーを外して`workflow_dispatch`のみを残す。テストや検証ジョブは削除しない。無効化中は手動実行もできない。

マージ条件は[ローカル検証](local-verification.md)の成功と、Yoshiharu23・vetagevleのうち作成者以外の1名による承認。マージ担当もこの2名に限定する。他の開発者のWrite権限は維持するため、これは運用規則であり技術的な操作制限ではない。

停止前のCI失敗履歴は消えず、成功扱いにもならない。課金・利用上限による未実行と、実際のテスト失敗を区別する。停止前の実行が残っている場合、無効化だけではキャンセルされない。テストの失敗をローカル結果の記録なしで無視してマージしない。

## 手動実行・自動実行の再開

1. 本PRをmainへマージし、mainのトリガーが`workflow_dispatch`のみになったことを確認する。課金・利用上限の問題も所有者が確認する。
2. CIを手動で使う場合、GitHub ActionsのCI画面でEnable workflowを選ぶ。CLIなら`gh workflow enable ci.yml`。再有効化は担当者の判断で実施する。
3. ActionsのRun workflowで対象ブランチを選ぶ。CLIなら`gh workflow run ci.yml --ref main`。自動トリガーの残る古いブランチへのpushでは起動する可能性があるため、再有効化前に作業ブランチも最新mainへ更新する。
4. 自動実行を戻す場合は別PRで下記トリガーを復元し、開発規則・READMEもCI必須へ戻す。定義の復元とGitHub側の再有効化の両方が必要。

```yaml
on:
  pull_request:
    branches: [main]
  push:
    branches: [main, 'feature/**']
  workflow_dispatch:
```

[GitHub公式の無効化・再有効化手順](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)。以下は保持する手動CIの検証内容。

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

Node.jsは [.node-version](../.node-version) の24系に揃える。公式Actionは確認したリリースのコミットSHAに固定する。依存更新時も同じ検証をローカルで実施し、手動CIを使った場合はその結果も確認する。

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

停止中のマージ前確認は[ローカル検証](local-verification.md)を正本とする。GitHub設定によるCI成功・承認者の強制は未導入。

B06では資料の制約・RLS・論理削除/復元をDBテストに含め、`db:test:rollback`で逆DDL・再適用をトランザクション内で検証する。最後にROLLBACKし、前後の資料・会員・ACL・監査のデータ指紋が同じことを確認する。手順は[資料メタデータ・分類](material-metadata.md)。

B07では担当資料のCRUD・原子的な保存・二重送信・同時編集・確認待ちの閲覧拒否・監査保護をDBで、登録から復元と通信エラー後の再送をPC/スマートフォンで検証する。切り戻し検証はB06/B07両方を対象とする。Driveへの実接続・アップロード・共有権限の検証は未実施であり、CI成功だけではB07全体の完了を意味しない。

B08ではSECURITY INVOKER検索のRLS・件数・ページ分割、日本語の複合検索、URLとキャッシュからの漏えい防止を追加検証する。ブラウザテストの外部プレビューは模擬応答で実行し、実際のDrive・YouTube・Colabへ接続しない。切り戻し検証はB06/B07/B08と本文検索基盤を含む。資料テーブルを参照する本文・取り込み状態を先に切り戻し、再適用後のRLS・外部キー・検索関数・直接閲覧禁止と、ROLLBACK後のデータ保持を確認する。

PR #79のDrive資料検索画面では、日本語・形式指定・空結果・条件クリア・通信失敗後の再試行・同期進捗をPC/スマートフォンで検証する。外部接続が必要な一覧と同期APIの応答はブラウザ側で模擬し、未認証の拒否とDrive未接続時の案内は実際のアプリAPIで確認する。従来のメタデータ検索・ページ分割・閲覧許可回収はDB統合テストで引き続き確認する。
