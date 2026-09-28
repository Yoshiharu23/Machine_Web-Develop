# Machine_Web-Develop

マシンエコノミクスのサークルWebアプリ開発プロジェクトです。
会員向けの資料・活動情報・メンバー情報をまとめ、サークル運営と学習活動を支えます。
外部向けには、サークル・部門・活動内容を紹介する公開サイトを整備します。

## 現在地

- **更新日：2026-09-28。資料メタデータ・分類とDB制約を整えました。**
- 対象：`Yoshiharu23/Machine_Web-Develop`。
- 確認時の `main` と `feature/toppage` は同一コミット `c176441` で、READMEのみでした。
- 議事録にはログインや資料CRUDの実装済み報告がありますが、初回確認時のリポジトリにはありませんでした。ユーザーの希望により新規開発しています。
- 新規開発は **TypeScript + Next.js（React）+ Supabase（PostgreSQL・Auth）** を基本構成にします。Flaskの再利用は前提にしません。
- 公開入口から招待制ログインへ進めます。B04で招待受諾・再設定・ログアウト・会員状態に基づく認可を追加しました。B05で3部門と権限に応じた運用管理への導線を追加しました。資料・イベントの機能は準備中、問い合わせ窓口の決定は子課題 #37 で管理します。

この文書群は「アプリ開発議事録 (1).pdf」（2025-12-06〜2026-04-12、全40ページ）を基にしています。議事録にある方針、実装済みという報告、今回の提案、未決事項を区別しています。

## ローカル起動

Node.js 24系・npm 11系を使用します。

```bash
npm ci
npm run dev
```

`http://localhost:3000` で公開入口を確認できます。会員ログインと `/app` はローカルSupabaseが必要です。[開発用Supabase](docs/supabase-development.md)に従って `db:start` → `db:reset` → `db:env` を実行してください。架空のテストアカウントのみを使用します。

検証は `npm run typecheck`、`npm run lint`、`npm run build` の順に実行し、`npm run test:install` でブラウザを取得してから `npm run test:ci` を実行します。詳しくは[開発環境と検証](docs/development.md)を参照してください。

## 資料案内

| 文書 | 内容 |
| --- | --- |
| [開発環境と検証](docs/development.md) | 初回起動、設定例、テスト、本番ビルド、コード配置 |
| [開発用Supabase](docs/supabase-development.md) | Docker、DB初期化、架空ユーザー、Auth・DB接続、リセット・停止 |
| [共通画面・デザイン](docs/ui.md) | ページ構成、権限に応じた導線、状態表示、色・余白・共通部品 |
| [資料メタデータ・分類](docs/material-metadata.md) | DB定義、分類と権限の分離、入力制約、論理削除、切り戻し検証 |
| [認証・認可の実装と検証](docs/authentication.md) | 招待・再設定、RLS、開発者専用の権限付与・回収、テスト |
| [運用権限・開発権限](docs/access-control.md) | 2名開発と複数名運用の役割・操作範囲 |
| [Issue・Projects管理](docs/project-management.md) | ステータス、期限、担当、完了の判断 |
| [マイルストーン](docs/milestones.md) | M0〜M5の到達目標と対象Issue |
| [CI](docs/ci.md) | GitHub Actionsの検証内容と実行方法 |
| [技術選定](docs/technology.md) | 採用構成、選定理由、構成案、学習順序 |
| [プロジェクト計画](docs/project-plan.md) | 目的、初期提供範囲、段階的な開発、担当の記録 |
| [機能・画面・権限](docs/requirements.md) | 公開／会員向け画面、資料ライブラリ、予定・出席、データの整理 |
| [開発バックログ](docs/backlog.md) | Issueとマイルストーンの索引 |
| [計画の最終点検](docs/plan-audit.md) | 要件とIssueの対応、不足分の補完、残る確認事項 |
| [決定事項・確認事項](docs/decisions.md) | 方針変更、議事録の参照ページ、未解決の判断事項 |
| [共同開発の進め方](CONTRIBUTING.md) | ブランチ、レビュー、完了の判断 |

## 開発の順番

1. TypeScript / Next.jsの新規プロジェクトを作る（B01、この雛形）。
2. 運用・開発の権限方針を確認し、運用担当者と担当範囲を確定する（B02・G01）。
3. Supabaseの開発用DB・認証と接続し、起動手順と検証手順を整える（B03）。
4. 認証と権限確認を整え、資料ライブラリを会員が利用できる状態にする（B04〜B09）。

基本方針はユーザー確認済みです。開発はYoshiharu23とvetagevleの2名、日常運用はYoshiharu23以外の数名とします。業務機能と本番環境への導入は後続Issueで進めます。

進捗・期限は [GitHub Projects](https://github.com/users/Yoshiharu23/projects/2)、作業内容は [Issues](https://github.com/Yoshiharu23/Machine_Web-Develop/issues) で管理します。
