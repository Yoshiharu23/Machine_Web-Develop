# CIと共通のローカル検証

2026-11-20に自動CIを再開する方針へ変更。ローカルの結果と最新コミットの `CI result` 成功URLをPRへ記録し、Yoshiharu23・vetagevleのうち作成者以外が承認する。マージ担当もこの2名とする。2名自身のPRはもう一方の承認が必要。他の開発者のWrite権限は変更しない。

## マージ前の手順

1. 作業変更をコミットし、未追跡・未コミットの必要ファイルがないか`git status`で確認する。
2. 作業ブランチで`git fetch origin`、`git merge origin/main`を実行する。競合を解消した場合もコミットする。
3. 下記の該当する検証を実施する。エラーが出たら後続へ進まず修正する。テスト後にコードを変えた場合は再検証する。
4. `git rev-parse HEAD`と`git rev-parse origin/main`、OS・Node.js・npm、実行コマンド・結果・未実施理由をPRへ記録する。秘密値を含むログは貼らない。
5. push後のPRの最新コミットが検証対象と一致し、GitHub Actionsの `CI result` が成功したことを確認して、指定担当者へ承認を依頼する。
6. マージ担当は直前にmainが進んでいないか再確認する。進んだ場合は取り込み・再検証する。PRを1件ずつマージし、同時マージを避ける。

## 文書・CI定義のみの変更

Macのターミナル、WindowsはWSLのUbuntuで、リポジトリのルートから実行する。Rubyが未導入のUbuntuでは一度だけ`sudo apt-get install ruby`で用意する。

```bash
npm run check:docs
ruby -e 'require "yaml"; (Dir.glob(".github/**/*.{yml,yaml}") + Dir.glob("render*.yaml")).each { |path| YAML.parse_file(path) }'
git diff --check origin/main...HEAD
```

出典・説明・コマンド・見出しリンクの整合も確認する。YAMLの構文成功だけでGitHub固有の仕様や実行成功は保証しない。テスト処理・依存関係などの動作まで変更する場合は、影響する検証も実行する。

## アプリ・DB変更の全体検証

CIと同じ検証項目を順番に実行する。ただしMac・WindowsとCIのUbuntuではOS・CPU・ネットワーク等が異なり、完全に同一の実行環境ではない。Node.js 24・npm 11を使う。`npm test`や`npm run test:ci`だけでは全体検証にならない。

### 事前準備

- 開発サーバーを停止する。Dockerを起動する。
- GitHubへpush済みの対象ブランチを、新しい検証用フォルダーへcloneする。通常開発の`.env.local`や`node_modules`をコピーしない。実在会員のデータや外部サービスのキーを使わない。
- 同じPCのclone・worktreeでもSupabaseのproject_idが同じならDBを共有する。別フォルダーだけではDBは分離されない。
- 下記の`db:reset`はローカルDBのデータを消去する。必要な開発データがある場合は実行せず、別PCまたは専用VMで検証環境を用意する。この手順はデータを消してよい架空データ専用環境で行う。共有検証・本番DBは使わない。
- Windowsは[READMEのWSLセットアップ](../README.md#windowsでのセットアップ)を利用する。Macは設定済みのDocker接続を使用する。

### 1. 文書・依存関係・公開画面

検証用フォルダーのルートで実行する。最初のビルドは`.env.local`のない状態で行い、次のDB段階では生成したローカル設定でビルドし直す。

```bash
export CI=true
export NEXT_TELEMETRY_DISABLED=1
npm ci
npm run check:docs
ruby -e 'require "yaml"; (Dir.glob(".github/**/*.{yml,yaml}") + Dir.glob("render*.yaml")).each { |path| YAML.parse_file(path) }'
node scripts/check-app-scripts.mjs
npm run typecheck
npm run lint
npm run build
npm run test:install
npm run test:ci
npx --no-install playwright test --config playwright.contact-dm.config.ts
npm run test:production
```

Ubuntuで初めて実行する場合は`npm run test:install`に代えて`npx --no-install playwright install --with-deps chromium`を使う。`CI=true`により通常の画面テストで一部テストだけの実行指定を拒否し、並列数をCIに合わせる。

`test:production`は公開refと架空キーで本番ビルドと公開・認証入口の画面検証を行います。実DBログインや外部配送の受け入れとは別です。次のDB段階ではローカル設定で再ビルドします。

### 2. DBの再構築・権限・認証・問い合わせ

消してよい専用ローカルDBであることを確認してから実行する。

```bash
npm run db:start
npm run db:reset
npm run db:test
npm run db:seed
npm run db:test
npm run db:test:rollback
npm run db:env
npm run build
npm run test:auth
npx --no-install playwright test --config playwright.contact-staging.config.ts
npx --no-install playwright test --config playwright.contact-auth.config.ts
npx --no-install playwright test --config playwright.contact-slack.config.ts
```

空DBからの構築、架空データの再投入、DBテストの再実行も含む。問い合わせテストは外部への実送信を模擬する。DB・認証テストを他のテストや開発操作と同時実行しない。

終了時は、途中で失敗した場合も次で検証環境を停止する。失敗内容を解決するまでマージしない。

```bash
npm run db:stop
```

## 記録と限界

PRに成功したコマンドと対象コミットを残す。ローカル結果をGitHubの「CI成功」として扱わず、停止前の失敗履歴を消さない。レビュー承認・マージの限定は運用規則であり、他のWrite保持者の操作をGitHub設定で禁止した状態ではない。

テストの成功は、Renderへの反映、共有DBへの適用、Drive等の実接続を保証しない。マージ後の反映と受け入れは各Issueの完了条件に従う。
