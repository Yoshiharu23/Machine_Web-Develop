import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  // ログイン前・未設定の公開ビルドでも動く。認可は各サーバー処理とRLSで行う。
  if (request.cookies.getAll().some(({ name }) => name.startsWith("sb-"))) {
    try {
      const { url, publishableKey } = getSupabasePublicConfig();
      const supabase = createServerClient(url, publishableKey, {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (values) => {
            values.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request });
            values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      });
      // 期限切れアクセストークンの更新とAuthサーバーによる検証。
      await supabase.auth.getUser();
    } catch {
      // 障害時も各データ取得で再検証するためアクセスを許可しない。
    }
  }
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export const config = { matcher: ["/app/:path*", "/auth/:path*", "/login", "/api/:path*"] };
