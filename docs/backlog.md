# 開発バックログ

更新日：2026-09-24。GitHub Issueを作業内容の正本、Projectsをステータス・期限の正本とする。Issueリンクは下段の索引を参照。
開発担当は全タスクYoshiharu23。運用担当は別の数名を選定する。期限は合意後にProjectsで設定する。新規開発の方針はユーザー確認済み。アプリ実装は未着手で、各タスクの完了状態は実装・検証後に更新する。

優先度は、P0＝着手の前提、P1＝初期版、P2＝次段階、P3＝将来候補。優先度と範囲は今回の提案。

## P0：新規開発と前提の確認

| ID | 作業 | 開発担当 | 依存 | 完了条件 |
| --- | --- | --- | --- | --- |
| B01 | TypeScript / Next.jsの雛形作成 | Yoshiharu23 | なし | App Routerの構成で起動し、型チェック・lint・buildが成功。依存バージョンとロックファイルを管理 |
| B02 | 初期版の範囲、権限、担当を確定 | Yoshiharu23 | なし | 一般会員・役職者・管理者、所属外閲覧、機密資料、公開プロフィールの扱いと担当・レビュー担当を合意 |
| B03 | 開発用Supabase・検証環境・起動手順 | Yoshiharu23 | B01 | 開発用DB・Authへ接続でき、秘密値なしの設定例・SQLマイグレーション・起動手順を用意。CIで型チェック・lint・buildを実行 |

## P1：会員が資料を利用できる初期版

| ID | 作業 | 開発担当 | 依存 | 完了条件 |
| --- | --- | --- | --- | --- |
| B04 | Supabase Auth・認可・RLSの実装 | Yoshiharu23 | B02, B03 | ログイン・ログアウト・会員失効を確認。未認証アクセスと権限外の直接API操作が拒否される |
| B05 | 共通画面・ダッシュボード・部門導線 | Yoshiharu23 | B04 | 3部門、資料、イベント等へ到達でき、権限に沿って表示される。スマートフォンで操作できる |
| B06 | 資料メタデータと分類を整える | Yoshiharu23 | B02, B03 | 新規DBで種類・分類・タグ・年度・閲覧範囲を扱える。データ変更の戻し方も記録 |
| B07 | Drive連携・役職者による資料更新 | Yoshiharu23 | B04, B06 | 許可された担当者が登録・編集・削除できる。Driveの共有権限も確認し、失敗時に不整合を残さない |
| B08 | 一覧・検索・フィルタ・閲覧 | Yoshiharu23 | B05, B06, B07 | 部門・年度・分類・タグ・キーワードで探せる。並び替え、空結果、PDF・Colab・動画、権限不足を確認 |
| B09 | 既存資料の試験移行・会員試用 | Yoshiharu23 | B07, B08 | 少量の承認済み資料で移行と会員試用が完了。旧リンク、機密資料、更新手順を確認してから全体移行を判断 |
| B10 | 活動・出席の既存フォームへの導線 | Yoshiharu23 | B04, B05 | 対象イベントに対応するフォームへ進める。回答データの閲覧先は会員向けリンクと分離 |
| B11 | 試験提供・運用手順を整える | Yoshiharu23 | B09, B10 | 提供先、費用上限、バックアップ・復旧、問い合わせ先を確定。会員による受け入れ確認が完了 |

## P2：内部の運用機能・公開サイトの充実

| ID | 作業 | 開発担当 | 依存 | 完了条件 |
| --- | --- | --- | --- | --- |
| B12 | 活動予定の登録・編集・キャンセル | Yoshiharu23 | B04, B11 | 予定の正本を決め、次回活動・一覧に反映。JSTの日付境界とキャンセル表示を確認 |
| B13 | 部屋予約後のSlack通知 | Yoshiharu23 | B12 | 通知先・条件を確定。7日前通知、重複防止、失敗・再送、変更・キャンセル時の挙動をテスト環境で確認 |
| B14 | 内部プロフィール・マイページ | Yoshiharu23 | B02, B04, B11 | 本人編集、内部公開範囲、他人の編集拒否、退会者の扱いを確認 |
| B15 | 公開コンテンツ・紹介画面 | Yoshiharu23 | B02, B05 | 概要・部門・沿革・公開メンバー・問い合わせ先が確認済み。写真等の公開可否を確認 |
| B16 | 活動紹介・note連携 | Yoshiharu23 | B15 | 活動紹介の管理元と記事連携方式を確定。表示・更新・取得失敗時の挙動を確認 |
| B17 | 公開サイトのアクセス解析 | Yoshiharu23 | B15 | 計測範囲・利用者への説明・保持方針を確定し、内部情報や個人情報を送らず公開ページを計測できる |

B15の素材収集や文案作成は初期版の開発と並行できる。公開機能のリリース時期は新しい日程の合意時に決める。

## P3：運用を見て判断する機能

| ID | 作業 | 開発担当 | 前提 | 完了条件 |
| --- | --- | --- | --- | --- |
| B18 | RAGチャットボット | Yoshiharu23 | B11＋導入合意 | 対象文書・回答範囲・費用・更新者・合格基準を決め、根拠提示、不明回答、権限分離を評価 |
| B19 | 出席DB統合・個人向け履歴 | Yoshiharu23 | B10, B12＋移行合意 | 参加希望と出席実績を区別して移行し、個人別閲覧と整合性を確認 |
| B20 | 追加ストレージ・通知拡張 | Yoshiharu23 | 利用量・運用課題の確認 | R2、Firebase、前日通知、カレンダー連携等を個別に採否判断し、必要なものだけタスク化 |

## タスクの更新ルール

開発担当はYoshiharu23。運用者による受け入れが必要な場合は、確認担当と確認内容をIssueに記録する。
ステータスと期限は [Projects運用](project-management.md) に従う。権限は [権限管理](access-control.md) を正本とする。
新規実装のコミットと検証結果を根拠に完了へ変更する。議事録の旧実装の完了報告を引き継がない。

## GitHub Issue索引

[Project #2](https://github.com/users/Yoshiharu23/projects/2) でステータス・期限を管理する。

| ID | Issue |
| --- | --- |
| B01 | [#1 TypeScript / Next.jsの雛形作成](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/1) |
| B02 | [#2 初期版の範囲、権限、担当を確定](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/2) |
| B03 | [#3 開発用Supabase・検証環境・起動手順](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/3) |
| B04 | [#4 Supabase Auth・認可・RLSの実装](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/4) |
| B05 | [#5 共通画面・ダッシュボード・部門導線](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/5) |
| B06 | [#6 資料メタデータと分類を整える](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/6) |
| B07 | [#7 Drive連携・役職者による資料更新](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/7) |
| B08 | [#8 一覧・検索・フィルタ・閲覧](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/8) |
| B09 | [#9 既存資料の試験移行・会員試用](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/9) |
| B10 | [#10 活動・出席の既存フォームへの導線](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/10) |
| B11 | [#11 試験提供・運用手順を整える](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/11) |
| B12 | [#12 活動予定の登録・編集・キャンセル](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/12) |
| B13 | [#13 部屋予約後のSlack通知](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/13) |
| B14 | [#14 内部プロフィール・マイページ](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/14) |
| B15 | [#15 公開コンテンツ・紹介画面](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/15) |
| B16 | [#16 活動紹介・note連携](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/16) |
| B17 | [#17 公開サイトのアクセス解析](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/17) |
| B18 | [#18 RAGチャットボット](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/18) |
| B19 | [#19 出席DB統合・個人向け履歴](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/19) |
| B20 | [#20 追加ストレージ・通知拡張](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/20) |
| G01 | [#21 運用責任者・運用担当者と担当範囲を確定する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/21) |
| G02 | [#22 初期版の目標日とIssueごとの期限を確定する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/22) |
| G03 | [#23 本番サービスの所有者・費用・復旧窓口を確定する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/23) |
| B21 | [#25 GitHub Actions CIを導入する](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/25) |
