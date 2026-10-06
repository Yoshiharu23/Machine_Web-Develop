# 問い合わせ通知ワーカー

更新日：2026-10-04。対象 #46/#61。サイト内会話の新着案内を配送するための準備で、実サービスへの送信・常駐起動・本番適用は未実施。

## 実装した範囲

独立したNode.js 24コマンド `scripts/contact-worker.ts` を追加した。担当者返信はResend API、新規受付・相談者の追記はSlack Incoming Webhookへ配送するアダプターを用意した。Resendは未決定時の仮候補で、契約・ドメイン登録・課金・アカウント作成はしていない。本人確認コードはこのワーカーの対象外で、問い合わせAPIが送る。共有検証用にResendへの送信処理を実装したが、実送信は未確認。

仕様の根拠：[Resend送信API](https://resend.com/docs/api-reference/emails/send-email)、[Slack Incoming Webhooks](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks/)。

通知には受付番号と固定の保護ページURLのみを載せ、相談本文・コード・セッションを含めない。Slackのリンク・メディアプレビューは無効にする。宛先メールはメールAPIの宛先欄だけに渡す。HTTPリダイレクトは拒否し、外部送信とDB要求は各5秒で打ち切る。プロバイダーの生エラーやレスポンスはログへ出さない。

メールはイベントIDを冪等キーとして渡す。Resendのキー保持は24時間なので、それを越える再送やSlack配送は重複する可能性がある。送信元・宛先・URLなどを変えて同じキーを使うとエラーになる場合がある。APIの受付成功をDBの `sent` として記録するが、受信箱への到達やメールの開封を保証するものではない。バウンス監視は未実装。

## 設定

[設定例](../.env.contact-worker.example)を参照。実値はワーカーを実行する環境の秘密値保管先から渡す。チャット・Issue・コミットへ貼らず、既存の公開アプリには管理キーを追加しない。

| 設定 | 用途 |
| --- | --- |
| `CONTACT_WORKER_ENV` | 今回は `staging` のみ。productionは拒否 |
| `CONTACT_SUPABASE_PROJECT_REF` / `CONTACT_SUPABASE_URL` | 検証専用DBのrefと完全一致するHTTPS URL |
| `CONTACT_SUPABASE_SECRET_KEY` | 検証DBのサーバー専用キー。公開キーは拒否。新形式キーの接続先との一致は実接続で確認が必要 |
| `CONTACT_SITE_ORIGIN` | 固定のHTTPS Origin |
| `CONTACT_REQUESTER_URL` / `CONTACT_STAFF_URL` | 同じOriginにある認証付き会話ページ。クエリ・ハッシュ・資格情報・local/preview画面は禁止 |
| `CONTACT_MAIL_FROM` | ドメイン確認済みの送信元メールアドレス |
| `CONTACT_RESEND_API_KEY` | メール送信キー |
| `CONTACT_SLACK_WEBHOOK_URL` | 指定担当者向けチャンネルのIncoming Webhook。Slack公式ホストのみ許可 |
| `CONTACT_DELIVERY_ENABLED` | 既定false。実送信を開始する段階でtrue |

共有検証アプリのURLは [環境資料](staging-environment.md) に記録があるが、`/contact/conversation` と `/contact/staff` は共有検証用の設定で有効になる画面として実装した。配置先は未更新で、既定の本番ビルドでは閉じている。URL形式の検査に成功しても、認証・ページの存在・宛先の正しさが確認できたことにはならない。

## コマンドと定期実行

```sh
# 既定。設定の形式だけ確認し、DBや外部サービスに接続しない
node scripts/contact-worker.ts
# 有効化済みの設定で最大10件を1回処理
node scripts/contact-worker.ts --send
# 最大10件を処理してから60秒待つ。停止まで繰り返す
node scripts/contact-worker.ts --watch
```

`--send` は失敗・完了記録不明があると終了コード1。`--watch` は現在のバッチを終えてから次回を待ち、同じプロセス内で重複起動しない。SIGINT/SIGTERMで処理中バッチを完了して停止する。各バッチは送信済み・失敗・完了記録不明の件数だけを出力する。DB要求が失敗した場合は固定文のエラーを出し、次の周期で再試行する。既存DBの2分リース・最大5回・失敗後の待ち時間・権限付き手動再送を使う。

これは常駐可能なコマンドの実装であり、OSサービス・GitHub Actions・クラウドCronへの登録ではない。Macで起動する場合もスリープ・プロセス終了時には配信が止まる。停止中の通知はDBに残る。無料枠のみの運用方針に従い、Render有料Cronや休止を回避する定期アクセスは作らない。常駐先・無料利用枠・監視責任者は #29/#23 で確認して決める。

## 実接続前に残る作業

1. メールサービス・送信元ドメイン・担当者用Slackチャンネルを決める。無料枠の上限を確認する。
2. 共有検証DBへレビュー済みマイグレーションを適用し、本人用・担当者用の保護画面を接続する。本人確認コードの外部メール配信、HTTPS Cookie、固定Origin、参加者制限も配置先で検証する。一般公開向けの濫用対策は別途必要。
3. 秘密値を実行環境へ設定し、設定検査を実施する。担当者とテスト送信先を確認してから配送を有効にする。
4. テスト受付・返信について `--send` で到達と本文非掲載を実測する。失敗・再試行・権限外閲覧の拒否を確認する。
5. 常駐先と監視担当を決め、失敗通知が最大回数で止まったときの確認・再送方法を引き継ぐ。バックアップ・通知ログの保持は #28 と調整する。

停止はプロセス終了と `CONTACT_DELIVERY_ENABLED=false`。DBや会話を削除する必要はない。配信コマンドの停止で公開受付自体が閉じることはないため、窓口の公開判断は別途行う。

## 通知の滞留監視（2026-10-05）

```sh
# 既定は使い方の表示のみ。接続なし
node scripts/contact-health.ts
# このMacのローカルDBを読み取り
node scripts/contact-health.ts --local
# ワーカーと同じ検証環境の設定を検査し、DBだけを読み取り
node scripts/contact-health.ts --staging
```

`--staging` は上記ワーカー設定を利用する。配送がfalseでも監視でき、送信サービスへの通信・イベント取得ロック・配送・再送・状態変更は行わない。RPCはservice_roleのみ許可し、10秒で打ち切る。本文・メール・案件番号・秘密値を出力せず、件数だけをJSONで返す。

- `pending`：送信待ち。`retrying`：5回未満の失敗。
- `exhausted`：5回試行済みで、有効な処理リースがない未送信。
- `stalled`：作成から15分以上の未送信。`expired_leases`：処理リースの期限切れ。
- `accepted`：配送API受付済み。メール到達・開封の件数ではない。

後半3種類の要対応状態（exhausted・stalled・expired_leases）のいずれかがあれば終了コード2。正常は0、設定・接続・応答異常は1。区分は重複するため足し合わせない。失敗直後で再試行待ちの件数だけでは警告しない。通知を意図的に止めている検証環境では滞留の警告が想定される。常駐監視や誰かへの通知はまだ登録しない。

要対応時はワーカーの起動状態・接続・サービス設定を確認し、担当画面で該当案件を確認する。原因解消後に権限のある担当が手動再送する。監視コマンド自体は再送しない。メールサービスのバウンス／苦情の受信と監視はサービス確定後の残件。
