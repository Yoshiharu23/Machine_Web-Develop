# 問い合わせ機能のレビュー用まとめ

更新日：2026-10-05。対象は [#37](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/37) と [実装タスク](contact-implementation-issues.md)。一般公開の問い合わせを、本人確認後にサイト内で受付・返信・履歴確認できるようにする変更。現段階はローカル実装と参加者限定の共有検証準備であり、一般公開完了ではない。

ブランチは `feature/contact-intake-44`。問い合わせ機能を参加者限定の共有検証に向けたドラフトとしてレビューする。実サービス設定・クラウドへの反映・一般公開は含まない。

## 実装と確認先

| 領域 | 変更内容 | 主な確認先 |
| --- | --- | --- |
| 本人確認・受付 | メールコード、本人用セッション、本人だけの会話、再送制限、送信IDによる重複防止 | `src/lib/contact/requester-handler.ts`、`src/features/contact/`、verification/intake SQL |
| 担当者 | 明示許可と有効会員資格、返信・担当割当・状態変更、同時更新の拒否 | `src/app/api/contact/staff/`、`src/components/contact/staff.tsx`、staff reply SQL |
| 未読・通知 | 表示したメッセージを既読化、通知待ち保存、リース、再試行、手動再送 | unread/notification SQL、`scripts/lib/contact-notifications.ts` |
| 保持期限 | 最後の完了から180日、認証情報の期限、共有メールと配送中データの保護 | retention SQL、`scripts/contact-cleanup.ts` |
| 共有検証 | 明示有効化、参加者許可リスト、HTTPS Cookie、Origin/Host照合、本人確認メール | `src/features/contact/runtime-config.ts`、`send-code.ts`、`scripts/check-staging.ts` |
| 外部配信準備 | ResendとSlackのアダプター、設定検査、1回/連続処理コマンド | `scripts/contact-worker.ts`、[通知運用](contact-notification-operations.md) |

細かな変更履歴・テスト結果は [開発記録](contact-development.md)、採用仕様は [問い合わせ仕様](contact-intake.md) を参照。

## 最初に確認する点

- 会員Authと問い合わせ本人確認は別。ブラウザーが指定したメール・所有者IDを受付時の本人として採用しない。
- スタッフ権限は一般の運用ロールから継承しない。担当RPCが現在の有効会員資格と問い合わせ担当指定を確認する。
- 返信保存・通知イベントの作成はDB側でまとめる。応答消失時の再送では元のコマンド情報を再使用する。担当返信は画面更新によってrevisionだけが差し替わらないことも確認する。
- 共有検証用サーバーキーはNext.jsサーバー内のみで使う構成。クライアントprops・公開環境変数・エラーへ出さない。既定では共有検証を有効にしない。
- 保持期限処理は案件に紐づく担当操作記録も連鎖削除する案。監査・バックアップ・外部通知の保存期間との整合を確定するまで定期削除を開始しない。
- 通知APIの成功は受信箱への到達保証ではない。送信後のDB記録失敗や再試行では通知が重複する場合がある。

## 設定が未定でも確認できること

このMacではDocker・ローカルSupabaseを使い、架空の `@example.test` 宛先とMailpitで試す。DBリセットは既存データを消すため、このレビューのために実行しない。環境準備は [ローカルDB手順](supabase-development.md) を参照。

```sh
npm run typecheck
npm run lint
npm run test:unit
npm run db:test
npm run build
npx playwright test tests/e2e/contact-closed.spec.ts
npx playwright test --config playwright.contact-staging.config.ts
npx playwright test --config playwright.contact-auth.config.ts
npm run check:docs
```

ブラウザテストの前に手動起動した開発サーバーを停止する。共有検証画面テストは架空の外部設定で拒否条件を確認するもので、クラウドDBや実メールへ接続しない。実キーをテストへ入れない。CIにも問い合わせの画面検証を追加したが、GitHubでのCI成功は未確認。

## 設定待ちと実装残件

| 区分 | 残る作業 |
| --- | --- |
| 未定の設定 | メールサービス・送信元、同意済みテスト参加者、Slackチャンネルと所有者 |
| 運用判断 | 実際の担当権限、配送の常駐先・監視、回答目安、削除・監査・バックアップ方針 |
| 共有環境 | レビュー済みSQLの適用、秘密値設定、配置、HTTPSでの本人確認・実メール・Slack到達確認 |
| 実装 | 配置先に合わせたIP・ボット対策、一般公開の導線と設定、メール不達の監視 |
| レビューと反映 | ドラフトPRの相互レビュー、GitHub CI、受け入れ後の公開判断 |

送信サービスと宛先は未定のまま扱う。Resendは仮候補で契約・登録していない。実送信・ワーカー常駐・定期削除は開始しない。一般窓口は準備中を維持する。公開・配置の担当は既存の [開発手順](../CONTRIBUTING.md) に従う。

## 投稿制限と通知監視の追加（2026-10-05）

同じ本人の新規受付と追記を全案件合計で直近1時間50件までに制限する。利用者行のロックで複数セッションの同時投稿も直列化する。既存の案件作成60秒・案件への追記3秒の制限は維持する。保存済み送信IDの再送は既存の内容照合へ進め、上限到達後でも二重登録しない。制限中も閲覧可能。APIは回数制限を429で返す。50件は初期値であり、一般公開前に運用量を見てレビューする。

IPやUser-Agentは保存していない。複数メールを使う攻撃・大量アクセスへの対策は配置先の信頼できるプロキシ設定とボット対策が必要で、投稿上限だけで一般公開可能とは判断しない。

通知は読み取り専用の集計RPCと [監視コマンド](contact-notification-operations.md#通知の滞留監視2026-10-05) で失敗・滞留を確認できる。メールの到達監視とは区別する。

DB変更は追加SQL `20261005010000_contact_message_budget.sql`、`20261005011000_contact_notification_health.sql`。既存会話・通知は削除しない。適用後の問題時は共有受付を無効化し、追加の修正SQLで復旧する。移動したprivate関数は新ラッパーから参照するため、単純なDROPや適用済みSQLの編集をしない。
