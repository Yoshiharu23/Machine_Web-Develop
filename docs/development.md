# 開発環境と検証

公開入口と招待制の認証画面、会員ホームを備える。会員機能には[開発用Supabase](supabase-development.md)が必要。[認証・認可の検証](authentication.md)も参照。公開ページだけならDB接続なしでも起動できる。

## 必要なもの

- Node.js 24系（[.node-version](../.node-version)）。ローカル検証は24.21.0、CIも24系。
- npm 11系。Node.jsのバージョン管理ツールを使う場合は、このディレクトリで24系へ切り替える。
- Git。ブラウザテスト用Chromiumは以下のコマンドで別途取得する。

確認コマンド：

```bash
node --version
npm --version
```

## 初回起動

Windowsでは[READMEのWindows向け手順](../README.md#windowsでのセットアップ)に従い、WSL 2のUbuntu内へNode.js・依存関係・リポジトリを用意する。以下のnpmコマンドもUbuntuのターミナルで実行する。

GitHub上で開発する場合は[READMEのCodespaces向け手順](../README.md#github-codespacesでのセットアップ)を参照する。会員機能の手動確認はPCへのポート転送を使い、無料枠・Privateポート・終了時の停止も確認する。Windows・Codespacesとも実環境での実行は未確認。

```bash
npm ci
npm run dev
```

ブラウザで `http://localhost:3000` を開く。現在の `npm run dev` はHTTPであり、HTTPSでは接続できない。`Ready`が出るまで起動ログを確認し、ターミナルを開いたままにする。`Ctrl+C`やターミナル終了で停止する。再起動時は再度 `npm run dev` を実行する。DBも使う場合の毎回の起動手順は[README](../README.md#2回目以降の起動)を参照。

| URL | 内容 |
| --- | --- |
| `/` | 公開入口、3部門の紹介、会員ログインへの導線 |
| `/login`、`/auth/recover` | ログイン、再設定・再送 |
| `/auth/callback`、`/auth/password` | 招待・再設定リンクの確認とパスワード設定 |
| `/contact` | お問い合わせ。設定後は[SlackのDM窓口](contact-slack-dm.md)へ案内、未設定時は「窓口準備中」 |
| `/app` | 有効会員のダッシュボードと利用できる部門への導線 |
| `/app/departments/<slug>` | 所属または担当部門の共通画面（3部門） |
| `/app/materials`、`/app/materials/<id>` | [資料ライブラリ](material-library.md)の検索・詳細・閲覧導線 |
| `/app/events` | 活動情報の掲載準備状況 |
| `/app/manage` | 運用担当・責任者の担当範囲と資料管理への導線 |
| `/app/manage/materials`とその配下 | 資料管理一覧・登録・編集・非表示・復元。詳細は[資料管理](material-management.md) |
| 存在しないURL | 404とホームへの導線 |

`/app` は現在の会員資格を照合して表示する。未認証・停止・退会時はログイン画面へ誘導する。B05の共通画面とデザインは[UIガイド](ui.md)を参照。全ページのnoindexは正式公開前の設定であり、認可はサーバーとDBで行う。

## 設定例

公開ページ以外はSupabase設定が必要。[.env.example](../.env.example)に設定項目を記載している。ローカルDBを起動し、公開キーと写真Storage用のローカル専用サーバーキーを含む`.env.local`を生成する。Gitへコミットせず、サーバーキーを公開変数にしない。

```bash
npm run db:env
```

`.env.local` はGit管理対象外。設定例には秘密値や本番情報を書かない。B01は外部フォントや画像APIにも依存しない。

## 検証コマンド

```bash
npm run typecheck
npm run lint
npm run build
npm run test:install
npm run test:ci
npm run check:docs
```

- `typecheck`：`next typegen`でルート型・next-env.d.tsを生成してからTypeScriptを検査する。初回clone直後でも実行できる。
- `lint`：Next.jsのCore Web Vitals・TypeScriptルール。警告も失敗にする。
- `build`：本番ビルドを `.next/` に出力する。
- `test:install`：固定したPlaywrightに対応するChromiumを取得する。LinuxでOS依存が不足する場合は `npx --no-install playwright install --with-deps chromium` を使う。
- `test:ci` / `test`：Supabase設定の単体テストに続けて、Playwrightで本番ビルドを起動し、PC・スマートフォンのChromiumで画面遷移、未認証でのアクセス拒否、キーボード操作、横幅、404を検証する。テスト対象を変更した後は必ず再ビルドする。
- テストは `127.0.0.1:3100` を使用し、終了時にサーバーを停止する。同じポートが使用中なら、そのプロセスを確認して停止する。別アプリを誤検証しないよう既存サーバーを再利用しない。
- 失敗時は `test-results/` にtraceを保存する。`npx --no-install playwright show-trace <trace.zipのパス>` で確認できる。

実DB・Auth・RLSは `npm run db:test`、認証ブラウザテストは `npm run test:auth`。認証テストは機密情報を含むtrace・画像・動画を保存しない。B26では業務機能も含めたE2Eを拡充する。画面はChromiumのみを自動検証し、Safari・Firefoxは対象外。

本番モードを手元で確認する場合：

```bash
npm run build
npm run start
```

## 配置

```text
src/app/(public)/page.tsx        公開入口
src/app/(member)/app/page.tsx    認証必須の会員ホーム
src/app/layout.tsx              日本語設定・メタデータ・本文スキップ
src/app/globals.css             共通の色・フォント・基本スタイル
src/components/                 公開・会員の共通レイアウト、状態表示、フォーム部品
src/features/departments/       3部門の紹介
src/features/workspace/         所属・担当・役割による画面導線の判定
tests/e2e/scaffold.spec.ts      起動後の画面・導線テスト
playwright.config.ts            本番サーバー起動とPC・スマートフォン設定
```

スタイルはCSS Modulesを使用する。B03で追加した`src/lib/supabase`・`src/types/database.ts`・`supabase/`は[開発用Supabase](supabase-development.md)を参照。認証画面は `src/app/auth`、会員APIは `src/app/api`、認可は `src/lib/auth` とDBマイグレーションで管理する。

ルートのAGENTS.md・CLAUDE.mdはNext.jsの開発サーバーが生成する案内を管理する。Next.js同梱ドキュメントを確認するためのもので、アプリの実行設定ではない。

## 依存の固定と更新

2026-09-25にnpmレジストリで安定版とpeerDependenciesを確認した。Next.js 16.3.6、React 19.3.0、Playwright 1.63.0を採用。TypeScript 6.0.3はtypescript-eslintの対応範囲（6.1未満）、ESLint 9.39.5はeslint-plugin-reactの対応範囲（9系まで）に合わせた。直接依存は完全なバージョン指定とし、package-lock.jsonをコミットする。

開発者が依存更新をIssue・PRで行い、作成者以外の開発者1名のレビューと同じ検証を通してYoshiharu23が取り込む。定期更新の自動化は未設定。

設定は[Next.jsの導入手順](https://nextjs.org/docs/app/getting-started/installation)、[ESLint設定](https://nextjs.org/docs/app/api-reference/config/eslint)、[Playwright連携](https://nextjs.org/docs/app/guides/testing/playwright)に沿う。テストは本番ビルドを対象にする。
