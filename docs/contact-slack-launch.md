# Slack受付の起動準備

> 現在は[SlackのDM方式](contact-slack-dm.md)を使用する方針。この文書のBot・Worker・自動チャンネル方式は将来用として保留。

2026-10-07確認。これは導入案と確認手順。課金設定、受付開始、保存データの削除はまだ行わない。実装と環境変数は[Slack受付](contact-slack.md)を参照。

## 推奨構成と費用

既存のRenderを使い、WebとBackground Workerを別サービスとして1台ずつ動かす。DBは現在のSupabaseを使う。サービスの小規模構成はそれぞれ512 MB、0.5 CPU相当（月7ドル）。検証ではこの構成から始め、メモリ不足や待ち時間が出たら見直す。

| 案 | 月額の目安（USD） | 使いどころ |
| --- | --- | --- |
| ローカルだけで模擬テスト | 追加のホスティング費用0 | 今のMacで画面・DB・模擬Slackの確認。実Slackの常時受付には使わない |
| Web 7ドル＋Worker 7ドル、Render Hobby、Supabase Free | 14ドル | 推奨する小規模な共有検証。Renderを操作する管理者は1名 |
| 同じ2台＋Render Pro | 39ドル | 複数人が各自のアカウントでRenderを管理する場合。Proの25ドルを加算 |

税、為替、帯域・ビルド等の超過料金、ドメインは別。既存の有料契約があれば二重に加算しない。Slackの有料化はこの案の前提にしない。サービスの金額・プラン名は契約画面でも確認する。

Supabase Freeは500 MBのDBと休止条件などの制約がある。公開運用でProへ変更する場合は月25ドルから別途必要で、14ドルの構成なら合計39ドルから、Render Proも使うなら64ドルからになる。既存プロジェクト数や追加利用によって変わる。14ドルは可用性を保証した本番運用の総額ではない。

Render FreeのWebは無通信15分で休止し、再起動に約1分かかる。Slackコマンドは3秒以内の応答が必要なので、ワーカーだけ有料にする構成では問題が残る。Webとワーカーを有料の常時稼働にする理由はこの受付経路にある。

出典：[Renderのサービス料金](https://render.com/pricing)、[Web・Worker各7ドルの構成例](https://render.com/articles/production-rails-hosting-guide)、[Renderの無料枠](https://render.com/docs/free)、[管理者人数とプラン](https://render.com/docs/platform-features-by-plan)、[Supabaseの料金と無料枠](https://supabase.com/pricing)、[Slackコマンドの応答期限](https://docs.slack.dev/interactivity/implementing-slash-commands/)。

## 管理者が用意するもの

- 接続先ワークスペースのURL・ID、相談者用の招待リンク
- 担当者のSlackユーザーID。表示名では指定しない
- [アプリ設定例](contact-slack-app.example.json)で作ったSlackアプリとインストール権限
- Bot Token、Signing Secret、ステージングDB用秘密キー、受付コード用のランダムな秘密値
- Renderの支払い担当者と運用担当者、上の構成の費用了承
- 相談データの保存期間と削除担当者

秘密値はRenderの環境変数に登録する。Git、Issue、PR、画面共有の記録へ貼らない。

## 起動手順

1. PR #75をマージし、診断コマンドがmainにあることを確認する。受付は `CONTACT_SLACK_ENABLED=0` のままにする。
2. 現在のWebサービス `machine-web-staging` のインスタンスを有料の512 MB構成へ変更する。既存のURL・ビルド・起動コマンドを維持する。実際の変更は費用を了承してから行う。
3. Background Workerの設定を用意する。作成・起動は手順6で行う。設定は下表。永続ディスクやHTTPポートは不要で、待機案件はSupabaseに保存する。
4. WebとWorkerに[環境変数の例](../.env.contact-slack.example)の実値を登録する。`APP_ORIGIN` は両方とも `https://machine-web-staging.onrender.com`。DBとSlackの接続先、担当者、秘密値を一致させる。旧方式の `CONTACT_STAGING_ENABLED` は0にする。
5. WebのShellで `node scripts/contact-slack-check.ts --verify` を実行する。DBの読み取り、ワークスペース・権限・担当者の確認に成功すること。招待や投稿は行わない。
6. `--health` とDBの状態を確認し、過去の待機・失敗案件があれば起動後に再処理してよいか確認する。Worker側だけ `CONTACT_SLACK_ENABLED=1` と `CONTACT_SLACK_DELIVERY_ENABLED=1` にして起動する。Web側はまだ0のままにする。
7. Workerのログで起動と待機を確認する。Webを `CONTACT_SLACK_ENABLED=1` にして再配置し、下の実操作テストを行う。失敗した場合は受付を0へ戻す。
8. 実操作テストと保存方針の確認が済んだら、管理者が受付開始を判断する。今回はステージング限定。本番用の環境フラグには未対応。

| Workerの項目 | 設定 |
| --- | --- |
| 名前 | `machine-contact-slack-worker` |
| リポジトリ | `Yoshiharu23/Machine_Web-Develop` |
| ブランチ | `main` |
| 種別・ランタイム | Background Worker / Node |
| リージョン | Singapore（既存Webと同じ） |
| インスタンス | 512 MB・0.5 CPU相当の有料プラン、1台 |
| Build Command | `npm ci --omit=dev` |
| Start Command | `node scripts/contact-slack-worker.ts --watch` |
| 自動デプロイ | 無効。管理者が反映する |
| 基本環境変数 | `NODE_VERSION=24`, `NODE_ENV=production`, `NEXT_PUBLIC_APP_ENV=staging` |
| その他の環境変数 | `.env.contact-slack.example` の各項目 |

Webの受付フラグとWorkerの受付フラグは別サービスの環境変数。診断用 `--verify` は受付フラグ0でも使えるが、Worker本体の `--check` / `--watch` は1が必要。`--watch` を停止フラグのまま起動すると終了する。

現在は1案件の処理後に60秒待って次へ進む。直ちにチャンネルが作られる保証はなく、集中すると待ち時間が増える。再試行や待ち時間の基準は実測して調整する。

## 実操作テスト

実施者・確認日時・対象コミット・結果を記録する。本文や秘密値は記録に残さず、架空の相談を使う。

- [ ] 非会員がフォームを開き、メール欄・カテゴリー選択なしで送信できる
- [ ] 通信断後の再送で受付が重複しない
- [ ] 招待リンクから想定したワークスペースへ参加できる
- [ ] 新規参加者に見える公開チャンネル・メンバー情報の範囲を管理者が確認した
- [ ] `/soudan 受付コード` が成功し、相談者・担当者・Botだけの非公開チャンネルが作られる
- [ ] 別の相談者のコード・チャンネルへアクセスできない
- [ ] 担当者への初回通知と、その後の新規メッセージ通知を端末で確認した
- [ ] 相談者による終了コマンドは拒否され、担当者の `/soudan-close 確認` でアーカイブされる
- [ ] 管理者が架空の相談チャンネルを完全削除でき、必要に応じてテスト参加者のアカウントを無効化できる
- [ ] Workerを一時停止しても案件が消えず、再起動後に処理される
- [ ] `--health` で異常な滞留がない。受付停止・Worker停止への切り戻しができる

## 保存・削除の提案

以下は未確定の運用案。まだ削除機能を追加していない。合意後、件数確認だけのモードを先に用意し、対象を確認してから削除する実装にする。

| 対象 | 推奨する扱い |
| --- | --- |
| Slack未参加の受付 | `waiting` かつコード期限切れから7日後にDBの受付を削除 |
| 終了した相談 | 自動アーカイブ後30日残し、管理者がSlackチャンネルを削除。DBの `closed_at` から30日経過した受付も削除 |
| 処理中・失敗中の案件 | 経過日数だけで削除しない。担当者が状況を確認する |
| 相談者アカウント | チャンネル削除とは別に、利用継続の要否を管理者が確認して無効化 |

30日は終了後の確認・訂正に備える案で、必須の保存期間という意味ではない。保管が必要な個別案件は担当者が理由と期限を決める。アーカイブやアカウント無効化だけではメッセージは削除されない。

DBを消してもSlackは消えず、Slackを消してもDBは消えない。バックアップ、出力ファイル、Slack側の保存設定も別に扱う。通常の削除手順でバックアップまで即時消去されるとは案内しない。

## 管理者へ渡す短い説明

> Slack連携の準備を進めた。小規模な検証はRenderのWebとWorkerを1台ずつ動かす案で、合計月14ドルが目安。複数人でRenderを管理する場合はプラン料金が別途かかる。接続先、担当者、Slackアプリの設定と費用の確認が済めば実操作テストへ進める。相談データは終了後30日、Slack未参加の受付は期限切れから7日で削除する案にしている。まだ受付開始や有料プランへの変更はしていない。
