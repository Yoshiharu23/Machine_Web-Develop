mock_provider "render" {}
mock_provider "supabase" {}

run "staging" {
  command = plan
  variables {
    environment = "staging"
  }
  assert {
    condition     = render_web_service.app.plan == "free" && render_web_service.app.num_instances == 1
    error_message = "検証環境はFree・1台を維持する。"
  }
  assert {
    condition     = render_web_service.app.runtime_source.native_runtime.auto_deploy_trigger == "checksPass"
    error_message = "検証はCI成功後のみ自動配置する。"
  }
  assert {
    condition     = render_web_service.app.custom_domains == null && supabase_settings.auth.project_ref == "afyqdlzryonojsrsriek"
    error_message = "検証環境に本番ドメイン・DBを接続しない。"
  }
  assert {
    condition     = jsondecode(supabase_settings.auth.auth).site_url == "https://machine-web-staging.onrender.com"
    error_message = "検証Auth URLの取り違えを拒否する。"
  }
}

run "production" {
  command = plan
  variables {
    environment = "production"
  }
  assert {
    condition     = render_web_service.app.plan == "0.5c-512mb" && render_web_service.app.num_instances == 1
    error_message = "本番は契約済みプラン・1台を維持する。"
  }
  assert {
    condition     = render_web_service.app.runtime_source.native_runtime.auto_deploy_trigger == "off"
    error_message = "本番は手動配置を維持する。"
  }
  assert {
    condition     = one(render_web_service.app.custom_domains).name == "ritsmceconomics.com" && supabase_settings.auth.project_ref == "glvbcpbwtzwbbahjshwo"
    error_message = "本番ドメイン・DBが一致しない。"
  }
  assert {
    condition     = jsondecode(supabase_settings.auth.auth).uri_allow_list == "https://ritsmceconomics.com/auth/callback"
    error_message = "本番callbackに別ドメインやwildcardを許可しない。"
  }
  assert {
    condition     = length(keys(jsondecode(supabase_settings.auth.auth))) == 2 && render_web_service.app.env_vars == null && render_web_service.app.secret_files == null
    error_message = "SMTPやRender秘密値をこのモジュールで上書きしない。"
  }
}

run "invalid_environment" {
  command = plan
  variables {
    environment = "preview"
  }
  expect_failures = [var.environment]
}
