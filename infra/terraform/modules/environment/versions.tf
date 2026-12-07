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
