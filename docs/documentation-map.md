# ドキュメントの役割と完了状況

更新日：2026-10-09

ドキュメントを増やす場合は、既存資料の責務を確認し、同じ運用ルールを複数ファイルへ複製しない。期限・担当・Issueの状態はGitHub ProjectsとIssueを正本とし、Markdownは背景、手順、検証結果、未解決事項を補足する。

## 正本と役割

| 資料 | 正本にする内容 | 書かない内容 |
| --- | --- | --- |
| [backlog.md](backlog.md) | Issueの索引、マイルストーンとの対応 | 個別の進捗・期限の二重管理 |
| [project-management.md](project-management.md) | Projectsの項目、Status、期限運用、担当ルール | サービス固有の手順 |
| [access-control.md](access-control.md) | アプリの役割、業務権限、開発・運用の境界 | 本番契約・請求・復旧の詳細 |
| [g02-release-plan.md](g02-release-plan.md) | 初期版の期限案、検証順、課金判断の前提 | サービスごとの障害対応手順 |
| [g03-production-operations-plan.md](g03-production-operations-plan.md) | 本番所有、費用、復旧、年度交代、運用担当タスク | SQLや機能の詳細仕様 |
| [continuous-delivery.md](continuous-delivery.md) | 検証自動配置・本番手動配置・DB変更時の停止と再開 | DB構造や実サービスの配置履歴 |
| [production-environment.md](production-environment.md) | 本番のコード設定・配置・認証・DNS・受け入れ手順 | 契約所有者や復旧目標の意思決定 |
| [staging-environment.md](staging-environment.md) | 共有検証環境の実体、配備履歴、無料枠の状態 | 本番の所有・費用方針 |
| [b07-drive-search-plan.md](b07-drive-search-plan.md) | Drive検索・同期の機能範囲、設定、実装・検証状態 | 運用担当者の責任分担 |
| [material-management.md](material-management.md) | 資料登録・編集・非表示・監査の機能仕様 | 本番契約や年度交代 |
| [material-library.md](material-library.md) | 会員向け一覧・検索・閲覧の仕様 | Drive接続の管理手順 |
| [development.md](development.md) | 開発環境、起動、検証コマンド | 本番の復旧手順 |

## 完了・未完了の整理

### 完了または実装済み

- ローカルのDrive OAuth接続、共有ドライブ・サブフォルダのメタデータ同期、キャッシュ検索、形式フィルター。
- 認可確認後にDriveへ遷移する会員向け資料一覧・詳細導線。
- 架空データによるDB、単体、E2E、型チェック、lint、build、文書チェック。
- Supabase Free + Render Freeによる共有検証環境の基本配置。

### 実Drive・本番受け入れ待ち

- 実共有ドライブを使った同期、権限継承、更新・削除、リンク切れ、レート制限の確認。
- 本番の契約所有者、費用負担者、代替管理者、復旧窓口、RTO/RPO。
- 運用担当者の本番アカウント、担当範囲、年度交代の実地確認。
- バックアップ・復旧・監視と、会員管理・監査保持を含む初期版受け入れ。

### 対象外または後続判断

- Drive本文の多形式抽出、embedding、ベクトル検索、AIチャット。
- 検証環境を開発者全員の閲覧性だけを理由に有料プランへ移行すること。
- 無料枠維持のための定期アクセスや、本番データを共有検証へコピーすること。

## 更新ルール

- 実装状態は、機能仕様の資料とこの一覧の両方で表現を一致させる。
- 「実装済み」と「実Drive・本番で受け入れ済み」を区別する。
- 完了したIssueはProjects・Issueを更新し、Markdownには検証コマンドと対象範囲だけを残す。
- 新しい手順は既存の正本へ追記し、独立した文書を作るのは責務が異なる場合だけにする。
