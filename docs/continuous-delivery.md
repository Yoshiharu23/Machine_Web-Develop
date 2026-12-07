# CIとCD：検証は自動、本番は手動

[#104 / B21-01](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/104) の運用規則。CIの検証内容は [CI](ci.md)、本番の初期設定は [本番配置](production-environment.md) を参照する。

## 日常の流れ

1. Issue → `feature/` ブランチ → 実装・ローカル検証 → push → PR。
2. GitHub ActionsがPRの統合結果を検証する。最新コミットの `CI result` 成功と、指定担当者の承認を確認する。
3. Yoshiharu23・vetagevleのどちらかがmainへマージする。mainのコミットに対してCIが再実行される。
4. mainのCI成功後、Renderが **machine-web-staging** を自動配置する。PRやfeatureブランチから共有検証へ配置しない。
5. Renderで配置が **Live** になったことと対象SHAを確認し、検証URLで画面・ログイン・変更機能を確認する。
6. 本番反映が必要なら、検証を終えたmainのSHAを記録し、本番サービスへ手動配置する。

| 環境 | 配置先 | Render Auto-Deploy | 操作 |
| --- | --- | --- | --- |
| 共有検証 | `machine-web-staging` / `main` | After CI Checks Pass (`checksPass`) | mainのCI成功後に自動 |
| 本番 | `machine-web-production` / `main` | Off | 運用担当者が成功済みコミットを選ぶ |

Terraformへの管理移管前は検証設定の正本は [render.yaml](../render.yaml)、本番は [render.production.yaml](../render.production.yaml)。既存サービスがBlueprint管理外の場合、ファイルをマージするだけでは設定は変わらないため、RenderのSettingsにも同じ値を設定する。[Terraform手順](terraform.md)で環境ごとの移管を完了した後はTerraformを正本とし、Blueprintを再同期しない。アプリの配置条件は従来どおり維持する。

CDはRender標準のGitHub CI連携で行う。追加のGitHubデプロイworkflowやDeploy Hook、Render APIキーは不要。Supabaseの本番管理キーやDrive・SMTPの秘密値をCIへ渡さない。

Renderはチェックが0件、または失敗がある場合に自動配置しない。ただし `neutral` / `skipped` は通過として扱うため、常に動く最終ジョブ `CI result` で必須ジョブの実成功を判定する。CIと最終ジョブの削除・スキップで配置条件を迂回しない。GitHubのブランチ保護を追加した状態ではない。

## DB変更を含むPRのルール

CDはアプリだけを配置する。Supabaseのマイグレーション・seed・会員登録は自動実行しない。自動配置を有効にしたまま、未適用のDB構造を必要とするPRをマージしない。

- **旧アプリと共存できる追加変更**：レビュー済みマイグレーションを対象の検証DBへ先に適用・確認してからマージする。実データへの影響と戻し方をPRへ記載する。
- **互換性を失う変更／適用順序が複雑な変更**：マージ前にRenderのAuto-Deployを **Off** にする。必要なら操作停止・バックアップ確認を行い、DB適用 → CI成功済みコミットの手動配置 → 機能確認の順で進める。完了後に **After CI Checks Pass** へ戻す。
- **本番**：毎回、適用対象DB・マイグレーション・旧アプリとの互換性を確認して、DB適用後に対象SHAを手動配置する。`db:reset` / `db:seed` は本番へ実行しない。

この手順はマージ担当が確認する運用規則であり、未適用マイグレーションをGitHubが自動検出する仕組みではない。

## 本番を手動で配置する

1. 本番の初期設定・DB・DNS・環境変数が完了していることを [本番配置](production-environment.md) で確認する。
2. main上の対象コミットの **CI result成功URL** と、検証環境で確認したSHAを照合する。
3. Renderの本番サービスで **Manual Deploy → Deploy a specific commit** を選び、同じSHAを指定する。サービス名・本番ドメインを確認して実行する。
4. 配置IDとSHAを記録し、**Live** を確認する。`/login` の表示だけでDB疎通や認証成功とは扱わず、本人のログインと対象機能を確認する。
5. 公開キー・接続URLなどの `NEXT_PUBLIC_*` を変更した場合は本番設定で再ビルドする。検証の成果物は流用しない。

本番の配置・戻し作業はYoshiharu23が担当する現行規則を維持する。担当交代は [G03](g03-production-operations-plan.md) に記録する。

## 配置失敗・一時停止・戻し方

- CI成功とRenderの配置成功は別。RenderがBuild failed / Deploy failedならログの最初のエラーを確認し、IssueとPRへ結果を残す。起動要求を受け付けただけで成功としない。
- 検証の自動配置を止める場合はRenderのAuto-Deployを **Off** にする。すでに始まった配置は設定変更だけで停止したとは扱わず、進行中の配置を別途確認する。
- 戻す前にDB互換性を確認する。前の安定コミット／配置へ戻してもDBは戻らない。本番は本番設定でビルドした成果物を使用する。
- 検証で過去コミットへの手動配置やRollbackをした後はAuto-Deploy設定を再確認する。原因を修正し、新しいmainのCI・動作確認後に `checksPass` へ戻す。
- 本番サービスのAuto-Deployは常に **Off** を維持する。

## 導入時の確認

- GitHubのCIワークフローを有効化し、この変更のPRで実際のActions成功を確認する。
- 検証RenderのRepository / Branchが対象リポジトリ / mainであり、Auto-DeployがAfter CI Checks Passであることを確認する。
- マージ後、mainのCI実行URL、Render配置ID、配置SHA、Live、機能確認結果を #104 に記録する。PR段階ではマージ後のCD成功を完了扱いにしない。
- 本番サービス未作成の場合、Blueprintの自動配置OFFだけを確認し、実サービスの作成・受け入れは #29 / #102 の後続工程とする。

## 公式資料

- [Render：CI連携と自動配置](https://render.com/docs/deploys#integrating-with-ci)
- [Render：BlueprintのautoDeployTrigger](https://render.com/docs/blueprint-spec#autodeploytrigger)
- [GitHub：ワークフローの無効化・再有効化](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)
