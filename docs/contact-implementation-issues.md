# 問い合わせ実装タスクの索引

更新日：2026-10-03。仕様は [問い合わせ機能](contact-intake.md)。作業内容・完了条件は各Issue、進捗・期限は [Projects](https://github.com/users/Yoshiharu23/projects/2) を正本とする。

| ID | Issue | 担当範囲 |
| --- | --- | --- |
| B05-01 | [#37](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/37) | 仕様と運用の決定 |
| B05-01-01 | [#44](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/44) | 公開フォーム・保存・受付保護・保持削除基盤 |
| B05-01-02 | [#45](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/45) | 担当者のサイト内返信・対応管理 |
| B05-01-03 | [#46](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/46) | Slack補助通知・失敗確認・再送 |
| B05-01-04 | [#47](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/47) | サイト内往復の結合検証・公開案内 |
| B05-01-05 | [#60](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/60) | メール本人確認・相談者画面 |
| B05-01-06 | [#61](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/61) | 未読管理・相談者への新着メール |

## 実装順と境界

#44 で保存・所有者・イベント契約を定義し、模擬認証で基盤を検証する。#45 と #60 がそれを利用し、続いて #46 と #61 を結合する。正式受付・サイト内往復・保持境界を #47 で検証する。#37 全体の完了を子の開発開始条件にはしない。

メールの本人確認は #60、新着メールは #61、Slack通知は #46 が担当する。#44 の通知イベント基盤を共用する。保持削除の基盤は #44、運用・監査・バックアップ整合は #28、最終検証は #47 とする。

## 管理上の引き継ぎ

#60・#61 はM2・priority:P1で作成した。Sub-issuesの親子設定、追加依存関係、Projectsの登録・項目更新は接続ツールに書き込み機能がなく未反映。本文の親・依存参照を実設定と混同しない。#37 に残件を記録している。

既存のProjects登録を確認してから未登録分を追加する。Status Backlog・Priority P1・Deadline status Unsetを基本とし、Areaは公開受付/相談者をPublic、担当者/通知をOperationsとして確認する。主担当・レビュー担当の具体名は #49 の決定と照合して各Issueへ反映する。期限は #22 で合意後に設定する。

文書は feature/contact-intake-44 の変更。レビュー時点のコミット・PRと検証結果は [レビュー用まとめ](contact-review.md) を参照する。実環境への反映は未実施。旧端末の feature/contact-window-37 の未pushファイルを回収したものではなく、承認内容から再構成した。
