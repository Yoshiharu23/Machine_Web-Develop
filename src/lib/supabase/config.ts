import { productionProjectRef } from "../deployment/production.ts";

export type SupabasePublicConfig = { url: string; publishableKey: string };

export function readSupabasePublicConfig(input: {
  url: string | undefined;
  publishableKey: string | undefined;
  environment?: string;
  projectRef?: string;
}): SupabasePublicConfig {
  if (!input.url || !input.publishableKey) {
    throw new Error("Supabaseの公開設定が不足しています。環境ごとの設定を確認してください。");
  }
  let url: URL;
  try { url = new URL(input.url); } catch { throw new Error("NEXT_PUBLIC_SUPABASE_URLが不正です。"); }
  const environment = input.environment ?? "local";
  const local = environment === "local" && url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname) && url.port === "54321";
  const cloud = /^[a-z0-9]{20}$/.test(input.projectRef ?? "")
    && url.origin === `https://${input.projectRef}.supabase.co`;
  const staging = environment === "staging" && cloud;
  const localCloud = environment === "local" && cloud;
  const production = environment === "production" && cloud && input.projectRef === productionProjectRef;
  if ((!local && !staging && !localCloud && !production) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Supabase接続先が環境設定と一致しません。クラウド環境では専用project refとHTTPS URLを指定し、本番に検証DBを使用しないでください。");
  }
  const key = input.publishableKey;
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    // ローカルCLIのlegacy anon JWTにも対応。署名検証はSupabaseが行う。
    // ここでは管理用キーが公開変数へ混入することを拒否する。
    try {
      const parts = key.split(".");
      if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) throw new Error();
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload.role !== "anon") throw new Error();
    } catch {
      throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEYには公開用キーを設定してください。管理用キーは使用できません。");
    }
  }
  return { url: url.origin, publishableKey: key };
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  // NEXT_PUBLIC_*はNext.jsによる静的置換のため、プロパティ名を直接指定する。
  return readSupabasePublicConfig({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    environment: process.env.NEXT_PUBLIC_APP_ENV,
    projectRef: process.env.NEXT_PUBLIC_SUPABASE_PROJECT_REF,
  });
}
