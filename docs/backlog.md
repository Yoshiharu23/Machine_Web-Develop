# 開発バックログ

更新日：2026-09-28。開発計画26件と管理事項3件に追加の開発運用改善・子課題3件を加え、計32件のIssueへの索引。作業内容・完了条件・依存関係はGitHub Issue、ステータス・優先度・期限は[Projects](https://github.com/users/Yoshiharu23/projects/2)を正本とする。

開発担当はYoshiharu23とvetagevle。Issueごとに主担当を決め、全体調整はYoshiharu23が行う。日常運用はYoshiharu23以外の数名。期限はG02で合意後に設定する。優先度はP0＝着手の前提、P1＝初期版、P2＝次段階、P3＝将来候補。

[計画点検](plan-audit.md)に、議事録・権限設計とIssueの対応を記録した。

## M0：運用・開発の方針確定

| ID | Issue | 優先度 |
| --- | --- | --- |
| B02 | [#2 初期版の範囲、権限、担当を確定](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/2) | P0 |
| G01 | [#21 運用責任者・運用担当者と担当範囲を確定する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/21) | P0 |
| G02 | [#22 初期版の目標日とIssueごとの期限を確定する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/22) | P0 |
| G03 | [#23 本番サービスの所有者・費用・復旧窓口を確定する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/23) | P0 |

## M1：開発基盤・認証・CI

| ID | Issue | 優先度 |
| --- | --- | --- |
| B01 | [#1 TypeScript / Next.jsの雛形作成](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/1) | P0 |
| B03 | [#3 開発用Supabase・検証環境・起動手順](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/3) | P0 |
| B04 | [#4 Supabase Auth・認可・RLSの実装](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/4) | P1 |
| B05 | [#5 共通画面・ダッシュボード・部門導線](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/5) | P1 |
| B21 | [#25 GitHub Actions CIを導入する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/25) | P0 |
| 開発体制 | [#40 2名開発への移行とvetagevleの開発開始準備](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/40) | P1 |
| 追加改善 | [#35 作業ブランチの命名規則をfeature/へ統一](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/35) | P2 |

## M2：初期版・資料ライブラリ

| ID | Issue | 優先度 |
| --- | --- | --- |
| B06 | [#6 資料メタデータと分類を整える](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/6) | P1 |
| B07 | [#7 Drive連携・運用担当による資料更新](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/7) | P1 |
| B08 | [#8 一覧・検索・フィルタ・閲覧](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/8) | P1 |
| B09 | [#9 既存資料の試験移行・会員試用](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/9) | P1 |
| B10 | [#10 活動ごとの出席ボタンと出席管理](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/10) | P1 |
| B11 | [#11 試験提供・運用手順を整える](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/11) | P1 |
| B05の子課題 | [#37 問い合わせ窓口の方式・連絡先・運用担当を決定する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/37) | P1 |
| B22 | [#27 会員招待・所属・利用停止の運用管理画面を実装する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/27) | P1 |
| B23 | [#28 監査ログとデータの保持・削除方針を実装する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/28) | P1 |
| B24 | [#29 本番環境・監視・バックアップ復旧を整える](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/29) | P1 |
| B26 | [#31 初期版の結合・権限・操作テストを整える](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/31) | P1 |

## M3：内部運用機能

| ID | Issue | 優先度 |
| --- | --- | --- |
| B12 | [#12 活動予定の登録・編集・キャンセル](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/12) | P2 |
| B13 | [#13 活動場所の管理を活動管理の場所欄に統一する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/13) | P2 |
| B14 | [#14 内部プロフィール・マイページ](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/14) | P2 |

## M4：公開サイトの充実

| ID | Issue | 優先度 |
| --- | --- | --- |
| B15 | [#15 公開コンテンツ・紹介画面](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/15) | P2 |
| B15-01 | [#51 サークル紹介資料を基に公開サイトの情報・デザインを刷新する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/51) | P2 |
| B16 | [#16 活動紹介・note連携](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/16) | P2 |
| B17 | [#17 公開サイトのアクセス解析](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/17) | P2 |
| B25 | [#30 お知らせ・公開情報の更新と承認を実装する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/30) | P2 |

## M5：将来拡張

| ID | Issue | 優先度 |
| --- | --- | --- |
| B18 | [#18 RAGチャットボット](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/18) | P3 |
| B19 | [#19 出席の個人履歴・集計・訂正と既存データ移行](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/19) | P3 |
| B19-01 | [#83 出席の本人取消・運用者訂正と変更履歴](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/83)（M3で先行実装） | P2 |
| B20 | [#20 追加ストレージ・通知拡張](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/20) | P3 |

## 着手と完了の判断

各Issueの「依存Issue」と「着手条件・確認待ち」を確認してから着手する。B01とB21の基盤作業は、運用担当者・期限・サービス所有者の調整と並行できる。M2の試験提供はB11に集約し、会員管理・監査・本番復旧・結合テストも完了条件に含める。

B15の素材収集や文案作成は初期版と並行できる。公開情報の編集・承認はB25、note連携はB16が担当する。B18〜B20は採用判断を経て進める将来候補で、初期版の必須機能にはしない。

権限は[権限管理](access-control.md)、状態と期限は[Projects運用](project-management.md)、段階の完了は[マイルストーン](milestones.md)に従う。運用者の受け入れ担当と検証結果をIssueに残し、必要なPRのマージ後にIssueとProjectsを完了へ更新する。議事録の旧実装報告を新規実装の完了証拠として扱わない。

## 追加管理・子課題

- [B24-01-02 / #58：他の開発者の認証メール配送・ログインを整える](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/58)
- [B14-01 / #56：ログイン後に本人のユーザーネームを設定・変更できるようにする](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/56)
- [G04 / #40：開発者の参加準備](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/40)
- [G04-01 / #49：GOAT-masaの開発開始準備](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/49)
- [B24-01 / #48：共有検証DBと検証用アプリ](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/48)
- [B05-01 / #37：問い合わせ窓口](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/37)。実装の孫課題はB05-01-01〜06（#44〜#47・#60・#61）。[問い合わせ実装タスク](contact-implementation-issues.md) を参照。

子課題の採番方法は[Issue命名規則](project-management.md#子課題の命名規則)を参照。進捗・期限はProjectsを正本とする。

B14の会員内一覧・項目別共有同意・写真・撤回と削除・操作履歴の実装仕様は[プロフィール](profile.md)を参照。保持期間と退会後の自動削除、監査の保持方針はB23で確定し、公開承認UIはB25で扱う。
