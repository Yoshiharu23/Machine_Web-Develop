# 技術選定と構成案

初回選定日：2026-09-24。共有検証の配置先は2026-09-30に更新。
ユーザーの「このリポジトリで新規開発」「Flaskに限定せず、運用と今後の仕事に役立つ技術を選ぶ」という指示に基づく選定。

## 1. 選定した構成

| 役割 | 技術 | このプロジェクトでの用途 |
| --- | --- | --- |
| 主言語 | **TypeScript** | 画面、フォーム、API連携、サーバー処理を共通の言語で書く |
| Webフレームワーク | **Next.js / React（App Router）** | 公開サイトと会員アプリ、共通レイアウト、サーバー処理をまとめる |
| データベース | **PostgreSQL（Supabase）/ SQL** | 会員・所属・権限・資料メタデータ・予定を管理 |
| 認証 | **Supabase Auth** | ログイン・セッション管理。会員資格と役職はアプリ側のデータで管理 |
| ファイル | **Google Drive API** | 議事録の方針を引き継ぎ、資料本体を扱う |
| スタイル | CSS Modules + 共通の色・余白定義 | HTML/CSSの基礎を学びつつ、コンポーネント単位で見た目を管理する設計案 |
| 依存管理 | npmとロックファイル | チーム内で再現できる開発環境を作る |

Next.jsにはTypeScriptの組み込みサポートがあり、Route Handlersを使って同じアプリにHTTP処理を実装できる。この構成を選ぶことで、小規模チームが管理するアプリの数を抑えられると判断した。[Next.js TypeScript対応](https://nextjs.org/docs/app/getting-started/installation)、[Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)。

SupabaseにはNext.jsとの認証連携の公式ガイドがあり、PostgreSQLの行単位のアクセス制御（RLS）を使える。認証と権限の設計は省略せず、会員・部門・役職ごとのアクセスを実装する。[Next.js連携](https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs)、[RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)。

## 2. 運用と学習の面で選んだ理由

- **画面からサーバーまで追いやすい。** TypeScriptでデータ構造を共有でき、画面・入力・DBの対応を学べる。型チェックとは別に、入力値の検証はサーバーでも行う。
- **Web開発の基礎を経験できる。** HTML/CSS、JavaScript、React、HTTP、SQL、認証、テスト、Gitレビューまで一つの実用品で学ぶ構成にする。
- **引き継ぎを考えやすい。** フロントとバックの別プロジェクトを初期から増やさず、起動手順とレビュー対象をまとめる。
- **DB設計の学習を残す。** Supabaseを単なる保存先として使わず、テーブル、外部キー、SQLマイグレーション、RLSをチームで管理する。

これは今回の規模・機能・学習目的に対する判断であり、特定の言語がすべての職種で最適という意味ではない。求人件数や給与の比較は行っていない。Pythonを使いたい処理が将来生じた場合は、RAGのバッチ処理などの必要性を確認して追加する。

学習上の負担として、TypeScriptの前にJavaScript、Next.jsの前にReactの基礎が必要になる。JavaScript → TypeScript → React → Next.jsの順に、小さい画面を作りながら学ぶ。[TypeScript公式入門](https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html)、[Next.jsの前提知識](https://nextjs.org/docs/app/getting-started)。

## 3. アプリ内の責務

1. ブラウザ：公開ページ、会員画面、検索・フォーム等の操作。
2. Next.jsのサーバー処理：認証済みユーザーと会員資格の検証、権限確認、入力検証、データ取得・更新、Drive・Slack連携。
3. Supabase Auth：ユーザー認証とセッション。
4. Supabase PostgreSQL：会員情報、所属、役割、資料情報、予定。RLSでもアクセスを制限する。
5. Google Drive：ファイル本体。共有範囲をアプリの閲覧範囲に合わせる。

ユーザー操作では本人のセッションを使う。管理用キーで日常のRLSを無条件に迂回する実装にしない。役割の自己変更を禁止し、権限を持たない会員はURLやAPIを直接呼んでも情報を取得できないようにする。

会員向けページやAPIを公開用の共有キャッシュに載せない。外部サービスの秘密値をブラウザへ送らない。SupabaseのSSR用クライアントは公式手順に従い、採用時のバージョンを固定する。[Supabase SSR](https://supabase.com/docs/guides/auth/server-side)。

## 4. 新規実装時のディレクトリ案

以下は全体の構成案。B01で作成したファイルと実行方法は[開発環境と検証](development.md)を参照。認証・DB・API等は該当Issueの実装時に追加する。

```text
src/
  app/
    (public)/           # 公開ページ（URLには括弧部分を含めない）
    (auth)/login/       # /login
    (member)/app/       # /app 以下の会員向けページ
    api/               # 必要なHTTPエンドポイント
  components/          # 共通UI
  features/            # 資料・会員・予定など機能別の処理
  lib/
    supabase/          # ブラウザ用とサーバー用クライアント
    server/            # 認可、Drive・Slack等のサーバー専用処理
  types/               # DBから生成する型など
supabase/
  migrations/          # テーブル・RLS等の変更履歴
  seed.sql             # 架空の開発用データ
tests/                 # 認証・権限・主要操作のテスト
docs/                  # 今回作成した計画・要件
```

最初は一つのアプリとして管理する。存在しない機能のために空のモジュールを大量に作らず、資料ライブラリから必要な単位を追加する。

## 5. 運用方式と未決事項

- 共有検証はRender FreeのNode.js Web Service、DB・認証はSupabase Freeを採用する。無料枠・非公開リポジトリ・3名開発という条件に合わせた判断。本番の配置先は稼働・費用・運用条件が決まった段階で確定する。[共有検証の構成](staging-environment.md)。
- 当初候補のVercelは、Hobbyで非公開リポジトリの共同開発をサポートせず、コミット作者に制約があるため、共有検証の第一候補から変更した。[Vercelの共同開発制約](https://vercel.com/docs/deployments/troubleshoot-project-collaboration)。
- RenderはNext.jsを通常のNode.jsサーバーとして動かせる。無料枠は15分無通信で休止し、次回アクセスに起動待ちがあるため、常時稼働の本番保証とは扱わない。[Next.js配置](https://render.com/docs/deploy-nextjs-app)、[無料枠](https://render.com/docs/free)。
- Next.jsはNode.jsサーバーやDockerでも動かせるため、提供先の変更が必要な場合にも対応できる。ただし自主運用では更新・監視等の担当が必要になる。[デプロイ方式](https://nextjs.org/docs/app/getting-started/deploying)。
- Supabaseの開発環境と本番環境を分ける。最初から既存の本番DBを変更せず、テストデータで開発する。
- Driveのアカウント・認可方式・管理者、認証メールの送信方法、通知の定期実行先は実装時に決める。
- 依存バージョンはB01の着手時点の安定版を確認して固定し、ロックファイルをコミットする。定期的な更新と検証の担当を決める。

## 6. 学習と開発の順番

1. HTML/CSSとJavaScript：静的なサークル紹介画面を作る。
2. TypeScriptとReact：型のある資料カード、フォーム、一覧を作る。
3. Next.js：公開画面と会員画面のルーティング、サーバー処理を学ぶ。
4. SQLとSupabase：資料テーブル、会員認証、権限を実装する。
5. Drive API：外部APIの認可・エラー処理を学ぶ。
6. テストと運用：型チェック・lint・build、権限のテスト、PRレビュー、デプロイ、復旧手順を経験する。

品質確認は型チェック・lint・本番ビルドに加え、B01で導入したPlaywrightのブラウザテストを実行する。認証・業務機能の追加時に、未認証／一般会員／運用担当の権限差と資料の登録・検索・閲覧を検証する。
