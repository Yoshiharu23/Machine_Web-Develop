# Machine_Web-Develop

マシンエコノミクスのサークルWebアプリ開発プロジェクトです。
会員向けの資料・活動情報・メンバー情報をまとめ、サークル運営と学習活動を支えます。
外部向けには、サークル・部門・活動内容を紹介する公開サイトを整備します。

## 現在地

- **更新日：2026-09-25。要件整理と開発管理の整備段階です。**
- 対象：`Yoshiharu23/Machine_Web-Develop`。
- 確認時の `main` と `feature/toppage` は同一コミット `c176441` で、READMEのみでした。
- 議事録にはログインや資料CRUDの実装済み報告がありますが、このリポジトリでは確認できません。ユーザーの希望により、このリポジトリで新規開発します。
- 新規開発は **TypeScript + Next.js（React）+ Supabase（PostgreSQL・Auth）** を基本構成にします。Flaskの再利用は前提にしません。

この文書群は「アプリ開発議事録 (1).pdf」（2025-12-06〜2026-04-12、全40ページ）を基にしています。議事録にある方針、実装済みという報告、今回の提案、未決事項を区別しています。

## 資料案内

| 文書 | 内容 |
| --- | --- |
| [運用権限・開発権限](docs/access-control.md) | 一人開発と複数名運用の役割・操作範囲 |
| [Issue・Projects管理](docs/project-management.md) | ステータス、期限、担当、完了の判断 |
| [マイルストーン](docs/milestones.md) | M0〜M5の到達目標と対象Issue |
| [CI](docs/ci.md) | GitHub Actionsの検証内容と実行方法 |
| [技術選定](docs/technology.md) | 採用構成、選定理由、構成案、学習順序 |
| [プロジェクト計画](docs/project-plan.md) | 目的、初期提供範囲、段階的な開発、担当の記録 |
| [機能・画面・権限](docs/requirements.md) | 公開／会員向け画面、資料ライブラリ、予定・出席、データの整理 |
| [開発バックログ](docs/backlog.md) | 29件のIssueとマイルストーンの索引 |
| [計画の最終点検](docs/plan-audit.md) | 要件とIssueの対応、不足分の補完、残る確認事項 |
| [決定事項・確認事項](docs/decisions.md) | 方針変更、議事録の参照ページ、未解決の判断事項 |
| [共同開発の進め方](CONTRIBUTING.md) | ブランチ、レビュー、完了の判断 |

## 最初に進めること

1. TypeScript / Next.jsの新規プロジェクトを作る（B01）。
2. 運用・開発の権限方針を確認し、運用担当者と担当範囲を確定する（B02・G01）。
3. Supabaseの開発用DB・認証と接続し、起動手順と検証手順を整える（B03）。
4. 認証と権限確認を整え、資料ライブラリを会員が利用できる状態にする（B04〜B09）。

基本方針はユーザー確認済みです。開発はYoshiharu23のみ、日常運用は別の数名とします。アプリ本体と本番の権限制御は未実装です。

進捗・期限は [GitHub Projects](https://github.com/users/Yoshiharu23/projects/2)、作業内容は [Issues](https://github.com/Yoshiharu23/Machine_Web-Develop/issues) で管理します。
