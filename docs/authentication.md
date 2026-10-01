# B04 認証・認可と開発者の権限管理

ローカル開発環境で招待制の会員認証を実装した。本番の接続・実在会員の招待・運用者の任命は行っていない。役割の正本は[運用権限・開発権限](access-control.md)。運用者向けの管理画面・会員管理操作はB22で追加する。

## 画面と認証の流れ

- `/login`：メールアドレスとパスワードでログイン。認証後、現在の会員資格がactiveの場合のみ `/app` に進む。
- `/auth/recover`：再設定メールの送信・再送。未登録のメールアドレスでも登録有無を表示しない。配送エラー時は時間をおいた再送を案内する。
- `/auth/callback`：招待・再設定リンクの確認。GETではトークンを消費せず、確認ボタンのPOSTでSupabaseのワンタイムトークンを検証する。メールスキャナによる先行消費を防ぐ。
- `/auth/password`：12文字以上の新しいパスワードを設定。確認欄との一致を要求し、更新後は全セッションのrefresh tokenを失効させて再ログインさせる。
- `/app`：有効会員だけが利用できる。表示名とログアウトを備え、B05で部門・資料・イベント・運用管理の導線を追加。資料本体は後続Issueで実装する。

期限切れ・使用済み・形式不正のリンクは再設定画面へ誘導し、招待メールは責任者への再送依頼も案内する。自己登録APIは無効。Authアカウントだけ作成しても、DBの有効会員レコードがなければ会員API・画面を利用できない。

ログアウトは現在のセッションを終了する。Supabaseのアクセストークン自体は有効期限まで残る仕様なので、紛失時などの即時アクセス停止には会員資格のsuspended / withdrawnを使う。パスワード再設定やログアウトだけを、会員資格停止の代わりに扱わない。

## サーバー・API・DBの境界

1. `src/proxy.ts` が認証Cookieを読み、Authの `getUser()` で検証・必要時に更新する。レスポンスと後続のリクエスト両方へCookieを反映する。
2. ページ・APIは `currentMember()` でAuth本人と現在のDB会員資格を確認する。proxyの通過やCookieの存在だけで許可しない。Cookie書込みはServer Actionで明示的に許可する。
3. 利用者自身の公開キー＋セッションでDBへアクセスし、RLSを通す。ブラウザー・Next.jsのアプリ処理に管理用キーを渡さない。
4. 認証・会員・APIレスポンスは `private, no-store`。DB取得はfetchのno-storeを使い、会員情報の共有キャッシュを作らない。認証URLにはno-referrerを指定する。
5. Server ActionはNext.jsのOrigin照合を使う。JSON更新APIは同一Originを必須にする。メールcallback先はlocalhost:3000、127.0.0.1:3000、E2E用127.0.0.1:3100の固定リストからのみ選ぶ。任意のnext・redirect_toは使わない。

`GET /api/me` は本人の表示名・所属・運用役割・担当範囲を返す。`PATCH /api/me` は表示名だけを受け付ける。未認証は401、資格なしは403、取得障害は503。停止・退会時のRLSは該当行を返さない。

## RLSとアクセス権

[B04マイグレーション](../supabase/migrations/20260926010000_authorization.sql)で次を定義する。

| 対象 | 許可する操作 |
| --- | --- |
| departments | 全員に部門名の参照 |
| members | 有効会員自身の参照、display_name列だけの更新 |
| department_memberships / member_operation_roles / operator_department_scopes | 有効会員自身の参照だけ |
| access_resources | membersは有効会員、departmentは所属または運用役割＋担当、confidentialは個別許可 |
| resource_grants | 本人の個別許可の参照だけ |
| access_audit | 一般アプリからは読書き不可。開発用管理処理のみ参照・追加 |

`access_resources` は資料本体を含まないACL（アクセス制御の単位）。`resource_grants` が会員ごとの機密閲覧許可を保持する。`GET /api/access/{id}` は利用者のRLSを通してACLだけを返し、許可がない場合と存在しない場合はともに404にする。B06で資料レコードからこのIDを参照し、資料テーブル自身にも同じ認可を適用する。ACLを別リクエストで確認しただけで資料取得を許可してはいけない。Drive本体の共有制御はB07〜B09で実装する。

`can_operate_department` は現在の運用権限を返す。一般会員はfalse、運用担当は担当部門のみ、責任者は全既存部門。**この結果を内容の閲覧許可には使わない**。責任者でも機密は個別許可、部門資料は所属または明示担当が必要。

会員資格・所属・役割・担当・個別許可はリクエストごとにDBから照合する。JWTやuser_metadataのroleは認可に使用しない。SECURITY DEFINERの補助関数はprivate schema、固定search_path、実行権限の限定でRLSの再帰を避ける。技術管理者というアプリロールは作らない。

## 初回責任者と役割の付与・回収（ローカル専用）

`npm run access:local -- <JSONファイル>` は開発者だけが使う。管理用キーは起動中のローカルCLIからメモリに読み、ファイルやログへ出さない。本番URLや接続先の指定は受け付けない。運用者へキー・CLI・共有パスワードを配布しない。

1. [開発用Supabase](supabase-development.md)を起動し、架空の受信者を用意する。
2. 入力ファイルをGit対象外の `supabase/.temp/` に保存し、`chmod 600` にする。初回招待は次の内容で実行する。

```json
{
  "action": "invite",
  "email": "first-lead@example.test",
  "display_name": "初回責任者テスト",
  "origin": "http://localhost:3000",
  "reason": "所有者が確認した初回責任者の任命検証"
}
```

```bash
npm run access:local -- supabase/.temp/invite.json
```

3. ローカルメール画面（127.0.0.1:54324）から招待を受け取り、パスワードを設定する。この時点では一般会員で、所属は未付与。未受諾の再送は同じJSONのactionを `resend` にする。受諾済みは再設定メールを使う。再送は既存の会員資格・役割を変更しない。
4. ローカルStudioのAuthで対象UUIDを確認し、別のJSONを作成する。申請の確認状況・見直し日をreasonと管理台帳に記録する。UUID・メール・秘密値をIssueへ貼らない。

```json
{
  "action": "configure",
  "member_id": "対象者のUUIDに置き換える",
  "display_name": "初回責任者テスト",
  "status": "active",
  "departments": ["finance"],
  "role": "operations_lead",
  "scopes": [],
  "reason": "初回責任者任命、所有者確認済み、次学期に見直し"
}
```

```bash
npm run access:local -- supabase/.temp/configure.json
```

5. 一般の運用担当ならroleを `operator`、scopesを担当部門IDの配列にする。所属と担当は別々に指定する。役割回収はroleを `null`、scopesを `[]` にする。停止はstatusを `suspended`、退会は `withdrawn`。全項目を明示し、既存の設定を取得・確認してから実行する。
6. `configure_member` RPCは変更と変更前後の監査記録を同一トランザクションで保存する。一般会員・運用担当・責任者はこのRPCを呼べない。引数不正なら全体をロールバックする。同じ会員への変更は直列化する。

監査のactorは、このローカル専用管理経路を実行する開発者 `developer:Yoshiharu23`。共有管理キーで人間の実行者を暗号学的に識別する仕組みではない。2026-09-28から開発者は2名だが、この固定ラベルは実行者を区別できない。各自の架空データ検証専用とし、共有環境・本番で使う前にB23で本人識別と実行経路を整備する。日常運用者の招待・停止はB22で本人のセッションから認可する処理と画面を追加し、B23で監査基盤を拡充する。

招待メール送信とDB登録は外部サービスをまたぐため単一トランザクションではない。送信後に会員登録が失敗した場合はアプリ利用を拒否し、CLIに再実行を案内する。役割は招待時に自動付与しない。送信後に監査追加が失敗した場合も成功扱いにせず、管理者の確認を要求する。

## 開発用メール設定

- 配送先はローカルのMailpitのみ。外部の受信箱には配信しない。
- CLI 2.118.0の既定送信元 `admin@email.com` を実メールで検証。これはローカルの架空送信元で、本番送信元ではない。
- 件名とHTMLは `supabase/templates/`、callback許可URLは `supabase/config.toml` で管理。テンプレートは `RedirectTo` と `TokenHash` を使用し、typeをinvite / recoveryに固定。
- リンクの有効期限は3600秒。再送間隔はローカル検証用に2秒。本番のSMTP・送信ドメイン認証・配信制限・送信監視はB22および公開準備時に設定・検証する。
- 設定を変えたら `db:stop` → `db:start`。テンプレートのリンクには認証トークンがあるため、メール本文・URLをIssueやログへ転記しない。

## 検証

```bash
npm run db:reset
npm run db:test
npm run db:seed
npm run db:test
npm run db:env
npm run typecheck
npm run lint
npm run build
npm run test:ci
npm run test:auth
npm run check:docs
```

DB統合テストは自己登録拒否、本人限定参照・編集、自己昇格や他人編集の拒否、複数所属、担当範囲、責任者の機密拒否、個別許可の付与・回収、技術管理アカウントの拒否、既存セッションに対する停止・退会・役割変更、監査とロールバックを検証する。

認証E2EはPC/スマートフォンでログイン・ログアウト、APIへの直接要求、2利用者間のキャッシュ分離、refresh token交換、招待メールの送信元とcallback、再送・受諾、再設定・使用済み・期限切れリンクを検証する。期限切れはテスト利用者のAuth送信日時を変更して再現し、配送失敗はこのプロジェクトのローカルメールコンテナを停止して再現する。テストは直列実行し、finallyで復旧・架空ユーザー削除を行う。他の開発作業と同時に実行しない。

[Supabase SSR公式](https://supabase.com/docs/guides/auth/server-side/creating-a-client)、[メールテンプレート公式](https://supabase.com/docs/guides/auth/auth-email-templates)とNext.js同梱ガイドに基づく。UI自動検証はChromiumが対象で、実SMTP・本番ドメイン・本番運用者の受入は今回の検証範囲に含めない。

## 標準メールの再設定（B24-01）

Supabase Freeの標準SMTPでも再設定できるよう、`/auth/callback?code=...` を受け付ける。送信元ブラウザーのPKCE verifier Cookieとコードを、確認ボタンのPOSTで `exchangeCodeForSession` に渡す。アプリcallbackのGETでは交換しない。verifierなし・別ブラウザー・期限切れ・使用済みは拒否し、外部URLへリダイレクトしない。既存の招待・再設定token_hash方式も維持し、混在パラメーターは画面で拒否する。

メールのSupabase確認URL自体はアクセス時に消費されるため、標準メールではメールスキャナーの影響が残る。送信先・送信数制限、配置済みバージョンと本人確認の状況は[共有検証環境](staging-environment.md)を参照。
