# Terraformによるインフラ管理

[B24-04 / #111](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/111) で導入する。**コードの追加と、クラウドの管理移管は別工程**。2026-12-06時点では定義・CI・手順を準備し、実環境へのimport / plan / apply、Blueprint切り離しは未実施。Terraform用の認証情報とstate保管先を準備してから移管する。

## 何を管理するか

Terraformは「どのサービスをどの設定で動かすか」をコードにする。stateはコードのresourceと実サービスIDの対応表、importは既存サービスをstateへ登録する操作、planは変更予定の確認、applyはその予定を実環境へ反映する操作。

| 対象 | 今回の管理 |
| --- | --- |
| Render検証・本番 | サービス名、プラン、リージョン、1台構成、main、ビルド・起動コマンド、ヘルスチェック、PRプレビュー、自動配置条件 |
| Render本番ドメイン | ritsmceconomics.com。wwwから本体への転送はRenderが自動生成 |
| Supabase既存プロジェクト | AuthのSite URLとRedirect URLsだけを部分更新 |
| Render環境変数・Secret Files | 管理画面で維持。APP_ORIGINを含めTerraformのignore_changes対象 |
| Supabase DB・RLS・Storageポリシー | 既存のsupabase/migrations。TerraformはSQLを実行しない |
| Supabaseプロジェクト本体・プラン・DBパスワード・会員 | 作成・削除・移行しない。Pro契約も従来どおり |
| SMTP・メールテンプレート・OAuth秘密値 | Supabase / Render / Google Cloudの管理画面で維持 |
| DNSレコード・ドメイン契約 | 管理サービスで設定。DNS管理先が未確定なのでProviderを追加しない |
| アプリ配置 | 検証はmainのCI成功後、本番は[手動CD](continuous-delivery.md)。Terraform CIでapplyしない |

RenderのProviderは環境変数をmap全体で扱うため、一部の公開値だけを宣言すると秘密値を消すおそれがある。今回のenv_vars / secret_filesは丸ごと外部管理とする。**ignore_changesはstateへの秘密値の保存を防ぐ機能ではない**。ProviderがReadする値や、Supabase settings importで取得する各種設定がstate・planに残る可能性がある。

## ファイルと環境の対応

| ディレクトリ | Render Service ID | Supabase project ref |
| --- | --- | --- |
| [staging](../infra/terraform/staging/main.tf) | srv-dav60uvlk1mc73f0r290 | afyqdlzryonojsrsriek |
| [production](../infra/terraform/production/main.tf) | srv-dc7ap0mtlv9c73dtcilg | glvbcpbwtzwbbahjshwo |

共通設定は[environmentモジュール](../infra/terraform/modules/environment/main.tf)。環境ごとに別のstateを使用し、Terraform workspaceの切り替えで環境を共用しない。importブロックを残し、誤って空のstateから新規サービスを作らない。

Terraform 1.17.3、Render Provider 1.9.1、Supabase Provider 1.11.1で固定・検証する。各ディレクトリの.terraform.lock.hclもGitへ含める。Apple Silicon / Intel Mac・Windows x64・Linux x64用のチェックサムを記録する。

## 1. 開発者のローカル検証（認証情報不要）

Windowsは[Terraform公式配布](https://releases.hashicorp.com/terraform/1.17.3/)のwindows_amd64 ZIPを展開してterraform.exeのフォルダをPATHへ追加する。Macは同じページのdarwin_arm64またはdarwin_amd64を使用する。公式SHA256SUMSでチェックサムを照合し、terraform versionが1.17.3であることを確認する。既存CLIが古ければ、専用フォルダをPATHの先頭に追加する。

以下はリポジトリのルートで実行する。PowerShellとmacOSのターミナルで共通のコマンド。Node.js 24 / npm 11は[開発手順](development.md)に従う。

```sh
terraform version
terraform fmt -check -recursive infra/terraform
terraform -chdir=infra/terraform/staging init -backend=false -input=false -lockfile=readonly
terraform -chdir=infra/terraform/staging validate
terraform -chdir=infra/terraform/production init -backend=false -input=false -lockfile=readonly
terraform -chdir=infra/terraform/production validate
terraform -chdir=infra/terraform/modules/environment init -backend=false -input=false -lockfile=readonly
terraform -chdir=infra/terraform/modules/environment validate
terraform -chdir=infra/terraform/modules/environment test
node --test tests/unit/terraform-plan.test.ts
npm run check:docs
```

initはProviderをダウンロードするためネット接続が必要。testはmock Providerを使い、実クラウドへの作成・課金・メール送信を行わない。実環境の差分・権限・API疎通はこのテストでは確認できない。

Provider更新時だけ、バージョン指定を更新し、各ルートとモジュールで次を実行してlockfile差分をPRへ含める。通常はinit -upgradeを使わない。

```sh
terraform -chdir=infra/terraform/staging providers lock -platform=darwin_arm64 -platform=darwin_amd64 -platform=linux_amd64 -platform=windows_amd64
```

## 2. 運用担当が認証とstateを準備する

実環境操作はYoshiharu23が担当し、権限移管は[権限管理](access-control.md)に従う。GitHubのWrite権限だけでは実行権限を与えない。

- RenderのAPIキーをRENDER_API_KEYへ設定する。対象workspaceはtea-dauafalg1s2s73c554ngでコードに固定。
- 対象プロジェクトを管理できるSupabase Personal Access TokenをSUPABASE_ACCESS_TOKENへ設定する。anon / service_roleキーやDBパスワードとは別。
- OSやパスワード管理ツールから現在のプロセスの環境変数へ渡す。トークンをコード・チャット・シェル履歴・PR・tfvarsへ書かない。Codexのプラグイン接続はTerraformへ認証を渡さない。
- TF_LOGなどのデバッグログを有効にしたまま実設定を読み取らない。plan JSON、state、ログをGitHub Actionsのログやartifactへアップロードしない。

state保管先を決めてからimportする。未設定ではTerraformは環境ディレクトリへローカルstateを作る。これは暗号化されない。単独担当者の初期取り込みに使う場合もFileVault等の暗号化されたPC・本人だけのアクセス権・保護されたバックアップが必要。Macは実行前にumask 077、Windowsはフォルダーのプロパティ→セキュリティで本人と必要なシステムアカウントに限定する。stateやplanをメール・Slack・Git・一般の共有フォルダで渡さない。

**複数人が実環境を操作する前に、ロック・暗号化・アクセス制御・履歴のある共有backendへ移す。** HCP Terraformを使用する場合のテンプレートを[cloud.tf.example](../infra/terraform/cloud.tf.example)に用意した。アカウント・組織・契約条件・保存先へのアクセス権を確認して用意し、検証・本番に別workspaceを作る。Execution ModeはLocalにしてVCSからの自動applyを設定しない。テンプレートを各環境のcloud.tfへコピーして組織名とworkspace名を書き換え、terraform login、各環境のterraform initを行う。ローカルstateが既にある場合は保護されたバックアップを取り、initが示す移行先とコピー内容を確認する。空のstateで取り込み直したり、一つのworkspaceを両環境へ流用したりしない。

共有backendの作成・契約はこのPRでは実施していない。cloud.tfはGit対象外なので、運用担当が保管先の名称・権限・復旧方法をIssueへ記録し、操作端末ごとに同じ接続設定を使う。テンプレートのまま実行しない。

## 3. 既存サービスを取り込む（まず検証環境）

1. 最新mainのレビュー済みコミットを使い、上記認証・state保管先と対象IDを確認する。
2. Render BlueprintのAuto SyncをOFFにし、初回planの確認中はDashboard・Blueprintから同じ設定を変更しない。アプリのAuto-Deployとは別設定。
3. 下記importを実行する。クラウドのサービスを作り直さず、stateへ既存IDを登録する。取り込み済みなら繰り返さず、state listで確認する。
4. planを保存し、補助チェックと人による差分レビューを行う。設定を含むplanの出力は保護された端末だけで確認する。

```sh
terraform -chdir=infra/terraform/staging init -input=false -lockfile=readonly
terraform -chdir=infra/terraform/staging import module.environment.render_web_service.app srv-dav60uvlk1mc73f0r290
terraform -chdir=infra/terraform/staging import module.environment.supabase_settings.auth afyqdlzryonojsrsriek
terraform -chdir=infra/terraform/staging state list
terraform -chdir=infra/terraform/staging plan -out=review.tfplan
node scripts/check-terraform-plan.ts staging infra/terraform/staging/review.tfplan
```

補助チェックは保存済みplanをterraform show -jsonでメモリ内へ読み、作成・削除・置換・環境の取り違えを拒否する。**設定変更の妥当性や秘密値の維持を自動で保証するものではない**。CLIを別の場所へ置く場合はTERRAFORM_BINに実行ファイルのパスを設定する。

Renderのplanにenv_vars / secret_filesの削除・変更がないこと、プラン・台数が変わらないことを確認する。Supabaseの初回importは全設定を取得するため、Authの2キーに絞るstate整理の差分が出ることがある。Providerは宣言したAuthキーをPATCHし、省略キーをリセットしない。ただし実設定とURLが異なればログイン先が変わるため、差分を確認してから進める。

期待しない変更があれば適用しない。管理対象の値はコードと実設定を照合し、必要ならPRで修正する。-target、-replace、-refresh=false、-lock=falseで検証を迂回しない。

## 4. 管理を移管して適用する

レビューが完了した時点で、対象サービスを管理しているBlueprintを**Disconnect**する（BlueprintやサービスのDeleteではない）。同じBlueprintに別サービスが含まれる場合は全対象の移管方針を先に確認する。Disconnectはサービスを削除せず、YAMLからの同期を止める操作。

- 移管前：render.yaml / render.production.yamlが現行管理。Terraformは取り込み・差分確認用。
- 移管後：Terraformが管理対象の正本。旧Blueprintを手動同期・再接続しない。YAMLは移行前の参照用として残す。
- 移管を中止する場合：apply前ならクラウドは変更されていない。Terraformの自動実行を止め、管理者がどちらを正本に戻すか記録する。stateを削除して解決しない。
- prevent_destroyは定義を残している間の削除防止。ファイル自体を消すと効かなくなるため、必ず保存planの補助チェックとレビューも行う。

Disconnect後にもう一度planを作り直し、同じ補助チェックとレビューを通す。レビュー後にコード・実環境が変わったらplanを作り直す。

```sh
terraform -chdir=infra/terraform/staging plan -out=review.tfplan
node scripts/check-terraform-plan.ts staging infra/terraform/staging/review.tfplan
terraform -chdir=infra/terraform/staging apply review.tfplan
terraform -chdir=infra/terraform/staging plan -detailed-exitcode
```

保存planへのapplyは確認プロンプトなしで変更を実行するため、前2行が成功し、差分を承認した場合だけ最後へ進む。終了コード0は差分なし、2は差分あり、1はエラー。差分が残れば完了にしない。Render Providerのskip_deploy_after_service_updateをtrueにして追加のdeploy要求を抑止するが、クラウド側の設定更新・ドメイン変更が無影響になる保証ではない。RenderのEvents・Live、本人のログインと既存機能を確認する。

## 5. 本番へ展開する

検証の取り込み・適用・再plan・操作確認が済んでから、本番用の別stateへ同じ手順で進める。

```sh
terraform -chdir=infra/terraform/production init -input=false -lockfile=readonly
terraform -chdir=infra/terraform/production import module.environment.render_web_service.app srv-dc7ap0mtlv9c73dtcilg
terraform -chdir=infra/terraform/production import module.environment.supabase_settings.auth glvbcpbwtzwbbahjshwo
```

本番Supabase IDは **glvbcpbwtzwbbahjshwo**。取り込み後のplan・チェック・applyはstagingをproductionへ置き換える。本番Auth URLとドメインはritsmceconomics.comになるため、[本番配置手順](production-environment.md)に従い、RenderのAPP_ORIGINと配置コード、Google OAuthのcallback、DNS、HTTPSもそろえる。TerraformはAPP_ORIGINやアプリの配置を自動変更しない。

DNS指定値は本体Aの216.24.57.1と、www CNAMEのmachine-web-production.onrender.com。MX/TXTを維持し、RenderでVerify・証明書発行を確認する。最新のドメイン切り替え状況は[#107](https://github.com/Yoshiharu23/Machine_Web-Develop/issues/107)に記録する。

完了時は対象mainのSHA、state保管先、import対象、planの変更概要、承認者、apply日時、再planの終了コード、動作確認を#111へ記録する。state・plan本体や秘密値は添付しない。

## CIと日常の変更

要件をIssue化 → feature/ブランチでTerraformを編集 → ローカル検証 → PR → 指定担当者の承認 → mainへマージ → 運用担当が対象環境のplan・レビュー・applyを行う。インフラ変更をアプリの自動配置が必要とする場合は、先に互換性と適用順を確認する。

[CI](../.github/workflows/ci.yml)にTerraform checksを追加し、fmt、3ディレクトリのvalidate、mock testを行う。CI resultはこのジョブの成功も必須にする。CIへクラウドAPIキーは渡さず、実環境plan・apply・state保存は行わない。plan補助チェックのテストは既存test:unitで動く。

## 公式資料

- [Render Terraform Provider](https://render.com/docs/terraform-provider)
- [Render Provider 1.9.1](https://registry.terraform.io/providers/render-oss/render/1.9.1/docs)
- [BlueprintのDisconnect](https://api-docs.render.com/reference/disconnect-blueprint)
- [Supabase Terraform手順](https://supabase.com/docs/guides/deployment/terraform/tutorial)
- [Supabase settingsの管理範囲](https://registry.terraform.io/providers/supabase/supabase/1.11.1/docs/resources/settings)
- [Terraform stateと秘密情報](https://developer.hashicorp.com/terraform/language/manage-sensitive-data)
- [HCP Terraformの実行モード](https://developer.hashicorp.com/terraform/cloud-docs/workspaces/settings#execution-mode)
