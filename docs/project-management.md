# Issue・Projects・期限管理

更新日：2026-09-28。開発担当はYoshiharu23とvetagevleの2名。運用担当はGitHubの利用を必須にしない。

## 管理する場所

- 作業内容・完了条件・判断の記録：GitHub Issue。
- ステータス・優先度・開始日・期限：GitHub Projects。
- 初期版などの到達目標：[6段階のMilestone](milestones.md)。個別Issueの期限とは区別する。
- 実装差分・検証結果：Issueを参照するPull Request。
- [バックログ](backlog.md) はIssueへの索引。進捗や期限をMarkdownと二重管理しない。

Project：[Machine_Web-Develop | 開発・運用管理](https://github.com/users/Yoshiharu23/projects/2)（非公開）。期限が未合意の場合は空欄を「未設定」として可視化し、勝手に確定日を作らない。

## ステータス

| Status | 意味 | 移す条件 |
| --- | --- | --- |
| Backlog | 将来候補・着手条件未確定 | Issueを作成した段階 |
| Ready | 着手可能 | 範囲・完了条件・依存関係・担当・期限を確認済み |
| In progress | 作業中 | 主担当が着手。原則として1人につき同時に1件 |
| Review | 実装・文書が揃い、確認中 | PRと検証結果があり、他方の開発者によるレビューまたは運用者の受け入れ待ち |
| Blocked | 作業を進められない | 理由、必要な回答、次回確認日または再確認の条件をIssueに記録 |
| Done | 完了 | 完了条件を満たした根拠を記録し、必要なPRがマージ済み |

Reviewでは原則として作成者以外の開発者が確認する。レビュー担当はPRのReviewersに指定する。例外時の記録は[開発手順](../CONTRIBUTING.md)に従う。運用者の画面確認は開発レビューと分ける。Issueを「対応しない」で閉じた場合は完了扱いの誤解を避け、結論を明記する。

## Projectsの項目

| 項目 | 型 | 運用 |
| --- | --- | --- |
| Status | 単一選択 | 上記6状態 |
| Assignees | GitHub標準 | 開発IssueはYoshiharu23またはvetagevleから主担当を1名指定。共同作業の分担は本文に記録。運用者氏名は確認後に本文へ記録 |
| Priority | 単一選択 | P0 / P1 / P2 / P3 |
| Area | 単一選択 | Governance / Foundation / Library / Operations / Public / Future |
| Start date | 日付 | 着手予定または実着手日 |
| Due date | 日付 | 作業の完了期限。JSTの当日末まで |
| Deadline status | 単一選択 | Unset / Proposed / Confirmed |
| Milestone | GitHub標準 | 初期版、後続機能等 |

## 期限の決め方と更新

1. 初期版の目標日を決め、依存関係を踏まえて各IssueにDue dateを設定する。
2. 見積もり中の日付はProposed、合意済みはConfirmedにする。空欄はUnsetにする。
3. Readyへ移す前に個別期限を確認する。将来候補はBacklog・期限未設定でよい。
4. 期限変更時は旧期限、新期限、理由、影響する後続Issueを本文またはコメントに記録してからProjectsを更新する。
5. 期限超過をDoneで隠さない。状態は実態のまま維持し、遅延理由と調整内容を記録する。

毎回の作業開始時に進行中・Blocked・期限超過を確認し、週1回の計画見直しで次の作業と期限を調整する。自動通知や定期監視はまだ設定していない。

推奨ビューは「ステータス別ボード」「期限一覧」「期限未設定」「ブロック中」。Due date昇順とPriorityで確認する。ビューの作成済み状態は実設定の確認結果と分けて記録する。

## 運用担当との受け渡し

運用担当からの要望・不具合は、既存の連絡手段で受けてYoshiharu23がIssue化する。連絡先は運用責任者の決定時に確定する。要望を受けた時点で開発期限を約束せず、優先度と影響を整理して回答する。

運用者の氏名や個人情報をProjects公開のために転記しない。Projectは非公開を維持する。

## 設定確認（2026-09-24）

- Project #2を非公開で作成し、Machine_Web-Developに紐付けた。
- 6つのStatusとPriority / Area / Start date / Due date / Deadline statusを作成した。
- 「期限・優先度一覧」「状態別ボード」「期限未設定」「確認待ち・ブロック中」の4ビューを作成した。
- 目標日の回答は未確定のため、現在の期限はUnset。G02で合意後に日付を設定する。
- Issue終了・PRマージとStatusの自動同期は未設定。Issueを閉じる際はProjectsも明示的に更新する。
- 既存の無題Project #1は変更していない。

優先度の正本はProjectsのPriorityとし、変更時にはIssueのpriorityラベルも合わせる。今後作成するIssueは手動でProject #2に追加する。自動追加のワークフローは未設定。

登録済み：開発計画26件（B01〜B26）と管理事項3件（G01〜G03）、計29件。完了済みのIssueも含む。2026-09-25の[計画点検](plan-audit.md)で不足分5件を追加し、完了条件・依存関係を更新した。期限確定は [G02 / #22](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/22) で追跡する。
