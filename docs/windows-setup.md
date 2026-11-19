# Windows開発環境とテスト実行

この手順は、WindowsのPowerShellでローカルSupabaseとテスト環境を構築する方法です。実行場所はリポジトリのルート（`Machine_Web-Develop`）です。

## 必要なもの

- Node.js 24系（確認済み: `v24.21.0`）
- npm 11系
- Docker Desktop
- Git

Docker Desktopは、Supabaseを起動する前に起動しておきます。

バージョン確認:

```powershell
node --version
npm --version
docker --version
docker info
```

## npmがPowerShellで拒否される場合

次のようなエラーが出る場合があります。

```text
npm.ps1を読み込むことができません
このシステムではスクリプトの実行が無効になっています
```

通常のnpmコマンドを使えるようにするには、管理者権限なしで次を実行します。

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

確認後、PowerShellまたはVS Codeを再起動します。

設定を変更しない場合は、`npm`の代わりに`npm.cmd`を使います。

```powershell
npm.cmd --version
```

## パッケージのインストール

```powershell
npm ci
```

`ECONNRESET`が出る場合は、npmレジストリとの通信が切断されています。設定を確認します。

```powershell
npm config get registry
npm config get proxy
npm config get https-proxy
npm ping
```

通常のレジストリに戻す場合:

```powershell
npm config set registry https://registry.npmjs.org/
```

プロキシを使っていない場合、古い設定を削除します。

```powershell
npm config delete proxy
npm config delete https-proxy
```

## ローカルSupabaseの構築

Docker Desktopを起動した状態で、次を順番に実行します。

```powershell
npm run db:start
npm run db:reset
npm run db:env
```

各コマンドの役割:

- `db:start`: Docker上でローカルSupabaseを起動
- `db:reset`: ローカルDBを再作成し、マイグレーションと架空データを投入
- `db:env`: ローカル接続用の`.env.local`を生成

`db:reset`はローカルDBを削除して再作成するため、手元のローカルデータが必要な場合は先に保全します。`.env.local`、`supabase/.temp/`、テスト用パスワードは共有・コミットしません。

Supabase Studioは次で開けます。

```text
http://127.0.0.1:54323
```

アプリ接続用のローカルAPIは次です。

```text
http://127.0.0.1:54321
```

## DB接続の確認

```powershell
npm run db:test
```

このテストでは、ローカルAuth、会員資格、所属、運用役割、担当範囲、RLS、資料権限、DB制約などを確認します。

## アプリの起動

```powershell
npm run dev
```

ブラウザで次を開きます。

```text
http://localhost:3000
```

## ブラウザテスト

初回だけPlaywright用Chromiumをインストールします。

```powershell
npm run test:install
```

単体テストとE2Eテスト:

```powershell
npm run test:unit
npm run test:e2e
```

CI相当のテスト:

```powershell
npm run test:ci
```

実DBの切り戻し検証と認証ブラウザテスト:

```powershell
npm run db:test:rollback
npm run test:auth
```

`test:auth`はローカルの架空アカウントやコンテナを操作するため、共有環境では実行しません。

## 一括確認コマンド

ローカルSupabaseの構築後、次を順番に実行します。

```powershell
npm run check:docs
npm run typecheck
npm run lint
npm run build
npm run test:install
npm run test:ci
npm run db:test
npm run db:test:rollback
npm run test:auth
```

## 停止

開発サーバーは実行中のPowerShellで`Ctrl+C`を押して停止します。ローカルSupabaseを停止する場合:

```powershell
npm run db:stop
```

再開するときは次を実行します。

```powershell
npm run db:start
```

## よくある問題

### `npm.ps1`の実行が拒否される

`Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`を実行してPowerShellを再起動します。設定を変更しない場合は`npm.cmd`を使います。

### `ECONNRESET`

npmレジストリ、プロキシ、VPN、ファイアウォールを確認します。`npm ping`が成功するネットワークで`npm ci`を再実行します。

### `ローカルSupabaseのstartに失敗しました`

Docker Desktopが起動していることを確認します。詳細なCLIエラーを確認するには次を実行します。

```powershell
npx --no-install supabase start
```

`npm run db:start`がWindowsでCLIを実行できない場合は、依存関係を再インストールしてから再試行します。

```powershell
npm ci
npm run db:start
```

### `db:reset`でSupabaseの状態を取得できない

まずSupabaseを起動します。

```powershell
npm run db:start
npm run db:reset
```

`Supabaseの公開設定を取得できません`と表示される場合も、`.env.local`やクラウドのキーを設定する必要はありません。`db:reset`は起動中のローカルSupabase CLIからAPI URLと公開キーを読み取るため、まず`db:start`を実行してください。

`db:start`が成功しても同じエラーになる場合は、公開キーの値を表示せずに状態を確認します。

```powershell
$status = npx --no-install supabase status --output json | ConvertFrom-Json
[pscustomobject]@{
  API_URL = [bool]$status.API_URL
  PUBLISHABLE_KEY = [bool]$status.PUBLISHABLE_KEY
  ANON_KEY = [bool]$status.ANON_KEY
}
```

`API_URL`と`PUBLISHABLE_KEY`または`ANON_KEY`が`True`であることを確認します。CLIの生のJSON出力には管理用キーが含まれるため、共有しないでください。
