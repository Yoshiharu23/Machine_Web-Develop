# GitHub Actions CI

ワークフロー：[CI](../.github/workflows/ci.yml)。実行一覧は [GitHub Actions](https://github.com/Yoshiharu23/Machine_Web-Develop/actions/workflows/ci.yml)。

## 自動CIの再開（2026-11-20）

[#104](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/104) で2026-10-21の一時停止を終了する。`pull_request`（main向けPRの作成・更新・再オープン）と `push`（main）で実行し、`workflow_dispatch` も残す。作業ブランチへのpush単独では起動しないため、PR作成後の二重実行を避けられる。

マージ条件は、変更に応じた[ローカル検証](local-verification.md)、最新コミットの `CI result` 成功、Yoshiharu23・vetagevleのうち作成者以外の1名の承認。正式な承認・マージはこの2名に限定する。他の開発者のWrite権限は維持し、GitHubのブランチ保護による強制は未導入。mainが進んだ場合は取り込み・再検証する。

CI成功後の検証自動配置と本番手動配置は [CD手順](continuous-delivery.md) を参照する。CIの成功は配置や本番へのDB反映の完了を意味しない。

## 有効化・手動実行・停止

- 定義の変更をPRで反映することと、GitHub側の無効化解除は別。所有者が `gh workflow enable ci.yml` またはActions画面の **Enable workflow** を実行する。
- 手動実行はActionsの **Run workflow** か `gh workflow run ci.yml --ref main`。PRの通常実行はPRとmainの統合結果を検証し、mainのpush実行は実際のマージコミットを検証する。
- 停止が必要なときは、先にRenderの検証CDを **Off** にしてから `gh workflow disable ci.yml`。再開はCI有効化・対象mainの成功確認後、Renderを **After CI Checks Pass** に戻す。
- 停止前の失敗履歴は消さない。課金・利用上限による未実行とテスト失敗を区別し、未実行・失敗を成功扱いにしない。停止中の緊急変更も検証記録と指定担当者の承認を必要とする。

[GitHub公式の無効化・再有効化手順](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)。

## 現在のチェック

- Markdownの相対ファイルリンク、行末空白、コードブロックの閉じ忘れ。
- GitHubのworkflow・Issueテンプレート・検証／本番Render BlueprintのYAML構文。
- Terraformのfmt・検証/本番/共通モジュールのvalidate・mock Providerによる環境分離テスト。実環境の認証・plan・applyは行わない（[Terraform手順](terraform.md)）。
- 最終ジョブ `CI result` による文書・アプリ・Supabase・Terraformジョブの成功確認。

外部URLの到達性、Markdownの見出しアンカー、YAMLの全GitHub仕様まではローカルチェック対象にしない。workflowの受理と実行はGitHub上でも確認する。

## アプリのチェック

ルートのpackage.jsonを検出し、Application checksも必須で実行する。

1. package-lock.jsonと必須scriptの存在を確認。
2. `npm ci`。
3. `npm run typecheck`。
4. `npm run lint`。
5. `npm run build`。
6. PlaywrightのChromiumとOS依存をインストール。
7. `npm run test:ci`（単体テスト後、ビルドを起動しPC・スマートフォンの画面・導線を検証）。
8. Slack DM案内を架空設定で検証。
9. `npm run test:production` で本番用の架空キーを使って再ビルドし、公開ページの検索掲載・認証Origin・未認証拒否をPC／スマートフォンで検証。

scriptの不足を `--if-present` で成功扱いにしない。アプリ検証が失敗した場合は最終ジョブも失敗する。以前のアプリ未作成時のスキップ分岐は残しているが、B01以降は適用されない。

Node.jsは [.node-version](../.node-version) の24系に揃える。公式Actionは確認したリリースのコミットSHAに固定する。依存更新時も同じ検証をローカルで実施し、GitHub Actions上の結果も確認する。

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

手元での全検証手順は[ローカル検証](local-verification.md)を正本とする。GitHub設定によるCI成功・承認者の強制は未導入。

B06では資料の制約・RLS・論理削除/復元をDBテストに含め、`db:test:rollback`で逆DDL・再適用をトランザクション内で検証する。最後にROLLBACKし、前後の資料・会員・ACL・監査のデータ指紋が同じことを確認する。手順は[資料メタデータ・分類](material-metadata.md)。

B07では担当資料のCRUD・原子的な保存・二重送信・同時編集・確認待ちの閲覧拒否・監査保護をDBで、登録から復元と通信エラー後の再送をPC/スマートフォンで検証する。切り戻し検証はB06/B07両方を対象とする。Driveへの実接続・アップロード・共有権限の検証は未実施であり、CI成功だけではB07全体の完了を意味しない。

B08ではSECURITY INVOKER検索のRLS・件数・ページ分割、日本語の複合検索、URLとキャッシュからの漏えい防止を追加検証する。ブラウザテストの外部プレビューは模擬応答で実行し、実際のDrive・YouTube・Colabへ接続しない。切り戻し検証はB06/B07/B08と本文検索基盤を含む。資料テーブルを参照する本文・取り込み状態を先に切り戻し、再適用後のRLS・外部キー・検索関数・直接閲覧禁止と、ROLLBACK後のデータ保持を確認する。

PR #79のDrive資料検索画面では、日本語・形式指定・空結果・条件クリア・通信失敗後の再試行・同期進捗をPC/スマートフォンで検証する。外部接続が必要な一覧と同期APIの応答はブラウザ側で模擬し、未認証の拒否とDrive未接続時の案内は実際のアプリAPIで確認する。従来のメタデータ検索・ページ分割・閲覧許可回収はDB統合テストで引き続き確認する。
