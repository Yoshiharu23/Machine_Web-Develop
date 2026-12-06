terraform {
  required_version = ">= 1.17.3, < 2.0.0"
  required_providers {
    render = {
      source  = "render-oss/render"
      version = "1.9.1"
    }
    supabase = {
      source  = "supabase/supabase"
      version = "1.11.1"
    }
  }
}

# 認証はRENDER_API_KEY / SUPABASE_ACCESS_TOKENから取得する。
provider "render" {
  owner_id                         = "tea-dauafalg1s2s73c554ng"
  skip_deploy_after_service_update = true
}
provider "supabase" {}

module "environment" {
  source      = "../modules/environment"
  environment = "production"
}

# 既存IDの取り込みが必須。IDを外して新規作成しない。
import {
  to = module.environment.render_web_service.app
  id = "srv-dc7ap0mtlv9c73dtcilg"
}
import {
  to = module.environment.supabase_settings.auth
  id = "glvbcpbwtzwbbahjshwo"
}

output "deployment" {
  value = module.environment.deployment
}
