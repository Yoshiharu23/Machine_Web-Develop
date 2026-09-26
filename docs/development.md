# 開発環境と検証

B01のNext.js雛形は架空データの2画面。B03で追加した初期DB・Authの検証環境は[開発用Supabase](supabase-development.md)を参照。画面デモはDB接続なしでも起動できる。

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

```bash
npm ci
npm run dev
```

ブラウザで `http://localhost:3000` を開く。終了はターミナルで `Ctrl+C`。

| URL | 内容 |
| --- | --- |
| `/` | 公開入口、3部門の紹介、会員画面デモへの導線 |
| `/app` | 架空の資料3件と部門一覧を表示する会員画面の雛形 |
| 存在しないURL | 404とホームへの導線 |

どちらもデモ表示であることを明記する。`/app` は現在認証なしでアクセスできるため、実在会員・内部資料・本番URLを入れない。画面の認証・認可はB04、共通画面の拡充はB05で行う。DB・Authの接続検証はB03の専用スクリプトで実施する。正式公開前の雛形として全ページにnoindexを設定しているが、これはアクセス制御ではない。

## 設定例

画面デモの起動に環境変数は不要。[.env.example](../.env.example)に設定項目を記載している。Supabaseを利用するときはローカルDBを起動し、公開キーだけを含むファイルを生成する。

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
- `test:ci` / `test`：Supabase設定の単体テストに続けて、Playwrightで本番ビルドを起動し、PC・スマートフォンのChromiumで画面遷移、直接アクセス時のデモ表示、キーボード操作、横幅、404を検証する。テスト対象を変更した後は必ず再ビルドする。
- テストは `127.0.0.1:3100` を使用し、終了時にサーバーを停止する。同じポートが使用中なら、そのプロセスを確認して停止する。別アプリを誤検証しないよう既存サーバーを再利用しない。
- 失敗時は `test-results/` にtraceを保存する。`npx --no-install playwright show-trace <trace.zipのパス>` で確認できる。

実DB・Auth・初期RLSのテストは別途`npm run db:test`で実行する。B04・B26で業務の許可条件と操作のテストを追加する。画面はChromiumのみを自動検証し、Safari・Firefoxは対象外。

本番モードを手元で確認する場合：

```bash
npm run build
npm run start
```

## 配置

```text
src/app/(public)/page.tsx        公開入口
src/app/(member)/app/page.tsx    会員画面デモ
src/app/layout.tsx              日本語設定・メタデータ・本文スキップ
src/app/globals.css             共通の色・フォント・基本スタイル
src/components/                 共通のデモ表示
src/features/demo/data.ts       型付きの架空データ
tests/e2e/scaffold.spec.ts      起動後の画面・導線テスト
playwright.config.ts            本番サーバー起動とPC・スマートフォン設定
```

スタイルはCSS Modulesを使用する。B03で追加した`src/lib/supabase`・`src/types/database.ts`・`supabase/`は[開発用Supabase](supabase-development.md)を参照。アプリのログインUIやAPIルートはB04以降で追加する。

ルートのAGENTS.md・CLAUDE.mdはNext.jsの開発サーバーが生成する案内を管理する。Next.js同梱ドキュメントを確認するためのもので、アプリの実行設定ではない。

## 依存の固定と更新

2026-09-25にnpmレジストリで安定版とpeerDependenciesを確認した。Next.js 16.3.6、React 19.3.0、Playwright 1.63.0を採用。TypeScript 6.0.3はtypescript-eslintの対応範囲（6.1未満）、ESLint 9.39.5はeslint-plugin-reactの対応範囲（9系まで）に合わせた。直接依存は完全なバージョン指定とし、package-lock.jsonをコミットする。

Yoshiharu23が依存更新をIssue・PRで行い、同じ検証を通して取り込む。定期更新の自動化は未設定。

設定は[Next.jsの導入手順](https://nextjs.org/docs/app/getting-started/installation)、[ESLint設定](https://nextjs.org/docs/app/api-reference/config/eslint)、[Playwright連携](https://nextjs.org/docs/app/guides/testing/playwright)に沿う。テストは本番ビルドを対象にする。
