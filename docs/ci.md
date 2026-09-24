# GitHub Actions CI

ワークフロー：[CI](../.github/workflows/ci.yml)。実行一覧は [GitHub Actions](https://github.com/Yoshiharu23/Machine_Web-Develop/actions/workflows/ci.yml)。

## 実行タイミング

- main向けのPull Request作成・更新・再オープン。
- mainまたはcodex/配下のブランチへのpush。
- mainに取り込まれた後は手動実行も可能。

GitHub Actions自体はリポジトリで有効になっている。権限・計画のPR #24はマージ済み。ワークフローは追加のCI導入PRでmainへ反映する。

## 現在のチェック

- Markdownの相対ファイルリンク、行末空白、コードブロックの閉じ忘れ。
- GitHubのworkflowとIssueテンプレートのYAML構文。
- 最終ジョブ `CI result` による必要なジョブの成功確認。

外部URLの到達性、Markdownの見出しアンカー、YAMLの全GitHub仕様まではローカルチェック対象にしない。workflowの受理と実行はGitHub上でも確認する。

## Next.js導入後のチェック

ルートにpackage.jsonが追加されたら、Application checksも必須で実行する。

1. package-lock.jsonと必須scriptの存在を確認。
2. `npm ci`。
3. `npm run typecheck`。
4. `npm run lint`。
5. `npm run test:ci`（監視モードを使わず、一度実行して終了するテスト）。
6. `npm run build`。

scriptの不足を `--if-present` で成功扱いにしない。アプリが存在しない現在はApplication checksを明示的にスキップする。アプリができた後に失敗した場合、最終ジョブも失敗する。

Node.jsは [.node-version](../.node-version) の24系に揃える。公式Actionは確認したリリースのコミットSHAに固定する。依存更新時はCIの成功も確認する。

## 権限と環境

CIのGitHubトークンは `contents: read` のみ。デプロイ、マージ、Issue・Projects更新は行わない。本番Supabaseの管理用キーやDrive・Slackの秘密値をこのCIに渡さない。

アプリ導入時は外部サービスをモックまたは専用テスト環境へ切り替え、本番データへの接続なしにテスト・ビルドできる設計にする。必要なテスト用設定はB03で用意する。

## 手元での確認

```bash
node scripts/check-project.mjs
ruby -e 'require "yaml"; Dir.glob(".github/**/*.{yml,yaml}").each { |path| YAML.parse_file(path) }'
```

アプリ導入後は `node scripts/check-app-scripts.mjs` と上記のnpmコマンドも実行する。

GitHubのプラン制約により、CI resultの成功をブランチ保護で強制する設定は未導入。Yoshiharu23がPR上でCI成功を確認してからマージする。
