variable "environment" {
  type        = string
  description = "既存の検証または本番。新規環境の作成には使用しない。"
  validation {
    condition     = contains(["staging", "production"], var.environment)
    error_message = "environment must be staging or production."
  }
}

locals {
  environments = {
    staging = {
      service_name = "machine-web-staging"
      service_id   = "srv-dav60uvlk1mc73f0r290"
      project_ref  = "afyqdlzryonojsrsriek"
      origin       = "https://machine-web-staging.onrender.com"
      plan         = "free"
      auto_deploy  = "checksPass"
      domains      = null
    }
    production = {
      service_name = "machine-web-production"
      service_id   = "srv-dc7ap0mtlv9c73dtcilg"
      project_ref  = "glvbcpbwtzwbbahjshwo"
      origin       = "https://ritsmceconomics.com"
      plan         = "0.5c-512mb"
      auto_deploy  = "off"
      domains      = [{ name = "ritsmceconomics.com" }]
    }
  }
  config = local.environments[var.environment]
}

resource "render_web_service" "app" {
  name              = local.config.service_name
  plan              = local.config.plan
  region            = "singapore"
  num_instances     = 1
  health_check_path = "/login"
  start_command     = "npm run check:${var.environment} && npm run start -- --hostname 0.0.0.0 --port $PORT"
  runtime_source = {
    native_runtime = {
      runtime             = "node"
      repo_url            = "https://github.com/Yoshiharu23/Machine_Web-Develop"
      branch              = "main"
      build_command       = "npm ci --include=dev && npm run check:${var.environment} && npm run build"
      auto_deploy_trigger = local.config.auto_deploy
    }
  }
  previews       = { generation = "off" }
  custom_domains = local.config.domains

  lifecycle {
    prevent_destroy = true
    # Mapの一部だけを書くと既存の秘密値を消すおそれがあるため全体を外部管理。
    # ignore_changesでもProviderのReadによりstateへ値が入る可能性がある。
    ignore_changes = [env_vars, secret_files]
  }
}

# プロジェクトの作成・削除・DBパスワード・課金はTerraformで管理しない。
# PATCHするAuthキーだけを宣言。SMTPやメールテンプレートは既存設定を維持。
resource "supabase_settings" "auth" {
  project_ref = local.config.project_ref
  auth = jsonencode({
    site_url       = local.config.origin
    uri_allow_list = "${local.config.origin}/auth/callback"
  })

  lifecycle {
    prevent_destroy = true
  }
}

output "deployment" {
  description = "取り込み対象と外部管理のAPP_ORIGIN。秘密値を含まない。"
  value = {
    service_id  = local.config.service_id
    project_ref = local.config.project_ref
    app_origin  = local.config.origin
  }
}
