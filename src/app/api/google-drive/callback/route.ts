import { cookies } from "next/headers";
import { exchangeGoogleCode, googleDriveCallbackOrigin, googleDriveStateCookie, googleDriveTokenCookie, verifyOAuthState } from "@/lib/google-drive/oauth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") ?? undefined;
  const code = url.searchParams.get("code");
  const jar = await cookies();
  const expected = jar.get(googleDriveStateCookie)?.value;
  jar.delete(googleDriveStateCookie);
  if (!code || !expected || !verifyOAuthState(state) || state !== expected) return new Response("OAuth認証を確認できません。", { status: 400 });
  try {
    const token = await exchangeGoogleCode(code);
    jar.set(googleDriveTokenCookie, token.accessToken, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/api/google-drive", maxAge: Math.max(60, token.expiresIn),
    });
    return Response.redirect(new URL("/app/materials?drive=connected", googleDriveCallbackOrigin()), 303);
  } catch {
    return new Response("Google Driveへの接続に失敗しました。", { status: 502 });
  }
}
