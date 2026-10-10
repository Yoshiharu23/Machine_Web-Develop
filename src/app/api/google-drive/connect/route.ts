import { cookies } from "next/headers";
import { currentMember } from "@/lib/auth/member";
import { createOAuthState, googleAuthorizationUrl, googleDriveStateCookie } from "@/lib/google-drive/oauth";

export async function GET() {
  const member = await currentMember();
  if (!member.ok) return new Response("認証が必要です。", { status: member.status });
  try {
    const state = createOAuthState();
    (await cookies()).set(googleDriveStateCookie, state, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/api/google-drive", maxAge: 600,
    });
    return Response.redirect(googleAuthorizationUrl(state), 302);
  } catch {
    return new Response("Google Drive接続の設定がありません。", { status: 503 });
  }
}
