export type SupabasePublicConfig = { url: string; publishableKey: string };

export function readSupabasePublicConfig(input: {
  url: string | undefined;
  publishableKey: string | undefined;
}): SupabasePublicConfig {
  if (!input.url || !input.publishableKey) {
    throw new Error("Supabase設定が不足しています。npm run db:envでローカル設定を作成してください。");
  }
  let url: URL;
  try { url = new URL(input.url); } catch { throw new Error("NEXT_PUBLIC_SUPABASE_URLが不正です。"); }
  // B03はローカル開発のみ。ホスト名の部分一致や環境名だけで本番を許可しない。
  if (url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname)
    || url.port !== "54321" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("B03のSupabase接続先はhttp://127.0.0.1:54321またはhttp://localhost:54321に限定しています。");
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
  });
}
