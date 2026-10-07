# 問い合わせをSlackで受け付ける

問い合わせは会員外の質問・入会相談も受け付ける。サイトには呼び名（任意）、相談内容、Slack利用への同意だけを置き、メール送信・カテゴリー選択・サイト内チャットは使わない。

## 利用の流れ

1. フォームを送ると、ワークスペースの招待リンクと `/soudan 受付コード` が表示される。画面を閉じる前にコピーする。受付コードは24時間有効。
2. 相談者が招待リンクからSlackに参加し、メッセージ入力欄でコマンドを実行する。コードは本人確認用なので他の人に渡さない。相談内容を共通チャンネルに書く必要はない。
3. ワーカーが非公開チャンネルを作り、相談者と設定済みの担当者を追加する。最初の相談内容と担当者へのメンションを投稿し、その後はSlackで会話する。
4. 担当者が専用チャンネルで `/soudan-close 確認` を実行すると、ワーカーがアーカイブする。管理者が内容を確認して完全削除し、不要な相談者アカウントも無効化する。アーカイブだけではワークスペースから退出しない。

招待リンクはワークスペースへの参加用で、専用チャンネルへの直接招待ではない。参加後のコマンドでSlackユーザーIDと受付を結び付ける。表示名から本人を推測しない。相談者は通常メンバーとして参加するため、公開チャンネルやメンバー情報へのアクセスはSlack側の設定に従う。

サイトからメールは送らない。Slackの登録・ログインにはSlack側の確認手続きがある。

## 管理者の設定

現段階はステージング限定で、初期状態は停止。本番環境では有効化できない。実Slackの接続確認が済んでから公開を判断する。

1. [アプリ設定例](contact-slack-app.example.json)の2つのコマンドURLを、ステージングの `/api/contact/slack/command` に変更してSlackアプリを作成する。
2. Bot権限 `commands`, `groups:write`, `groups:read`, `chat:write`, `users:read` を確認し、対象ワークスペースにインストールする。Events API、メール閲覧権限、ユーザートークンは不要。
3. [環境変数の例](../.env.contact-slack.example)をもとに、Webとワーカーへ同じ設定を登録する。ワークスペースID、アプリID、招待URL、担当者のユーザーIDを指定する。Bot Token・Signing Secret・DB用秘密キー・受付コード用秘密値はホスティングの秘密設定へ登録し、IssueやPRには貼らない。受付コード用秘密値は `openssl rand -hex 32` で生成できる。
4. DBマイグレーションを適用する。旧問い合わせデータはそのまま残る。`CONTACT_SLACK_ENABLED=1` のとき旧受付・サイト内会話の経路は停止する。
5. 常時稼働するNode.js 24のプロセスを用意し、`node scripts/contact-slack-worker.ts --check` で設定の形式を確認する。この確認だけではSlackやDBへの接続は検証しない。
6. `CONTACT_SLACK_DELIVERY_ENABLED=1` を設定し、`node scripts/contact-slack-worker.ts --watch` を起動する。1回だけ動かす場合は `--send`。Webのリクエスト終了後に処理を続ける実装ではないため、Webとは別に常時稼働の実行先が必要。
7. 担当者とは別のテストアカウントで、受付、参加、コマンド、チャンネル追加、相談、通知、終了まで確認する。担当者はSlackで新規メッセージの通知を設定する。Botが個人の通知設定を強制変更することはない。

無料のWebホスティングが休止すると、Slackコマンドの応答期限に間に合わない場合がある。公開前にWebの応答時間とワーカーの稼働方法を確認する。ワークスペースを変更する場合は受付・ワーカーを停止し、処理中の案件を整理してから切り替える。同じDBを複数ワークスペースの受付に使わない。

## 障害時

- フォームは同じ内容を再送しても同じ受付を返す。画面を閉じた場合のコード再発行は未対応。
- Slackリクエストは署名、5分以内の時刻、ワークスペースID、アプリIDを検証する。コマンドには受付の保存だけを行い、チャンネル作成は後で処理する。
- ワーカーはDBの排他制御で案件を取得する。チャンネルのID、作成者、名前、非公開設定、共有設定、参加者を確認し、不一致なら招待・投稿を止める。
- Slackの障害は最大5回まで再試行する。管理者は `slack_contact_requests` の `state`, `attempts`, `last_error`, `lease_until` を確認する。5回失敗、2分以上の処理中、長時間の待機があれば設定とSlackの状態を確認する。自動監視通知は未実装。
- 作成直後に通信が切れた場合は同名チャンネルを検証して再利用する。投稿直後の通信断では冒頭メッセージが重複する可能性がある。再試行前にチャンネルIDを消したり別のチャンネルIDへ書き換えたりしない。
- アーカイブ後に通信が切れた場合は、アーカイブ済みであることを確認して終了する。完全削除は自動化しない。
- 受付は全体で10分20件まで。これは総量制限であり、特定の相手による枠の占有を防ぐものではない。公開前に必要に応じてホスト側のレート制限を追加する。
- 新受付のDBデータは自動削除しない。Slackチャンネルを削除してもDBの最初の相談文は残る。公開前に保存期間と削除手順を決める。旧受付用の削除スクリプトは新テーブルを対象にしない。

## ローカル確認

ローカルSupabaseを起動してマイグレーションを適用し、`node scripts/contact-slack-dev.ts` を実行する。`http://127.0.0.1:3103/contact` に架空データ用の画面が出る。Slackの設定はダミーで、実際のチャンネル作成やメール送信は行わない。

- `npm run test:unit`：署名、入力、チャンネルの検証、作成の再開、アーカイブ
- `npm run db:test`：同時受付、本人紐付け、処理の排他、終了、一般利用者のアクセス拒否
- `npx playwright test --config playwright.contact-slack.config.ts`：PC・スマホの入力、通信断後の再送、Slack署名付き受付

## 公式仕様

- [Slackコマンドと応答期限](https://docs.slack.dev/interactivity/implementing-slash-commands/)
- [リクエスト署名](https://docs.slack.dev/authentication/verifying-requests-from-slack/)
- [非公開チャンネルの作成](https://docs.slack.dev/reference/methods/conversations.create/)
- [参加済みユーザーのチャンネル招待](https://docs.slack.dev/reference/methods/conversations.invite/)
- [アーカイブ](https://docs.slack.dev/reference/methods/conversations.archive/)
- [管理APIによる削除（Enterprise対象）](https://docs.slack.dev/reference/methods/admin.conversations.delete/)

## 切り戻し

Webの `CONTACT_SLACK_ENABLED=0` とワーカーの `CONTACT_SLACK_DELIVERY_ENABLED=0` を設定し、ワーカーを停止する。DBの新テーブルや既存のチャンネルは削除しない。処理中の案件は管理者が確認する。旧サイト内受付を再開する場合は旧設定を別途確認し、意図せず両方を動かさない。
