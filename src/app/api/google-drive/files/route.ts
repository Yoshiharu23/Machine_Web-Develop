import { cookies } from "next/headers";
import { currentMember } from "@/lib/auth/member";
import { listAllGoogleDriveFiles } from "@/lib/google-drive/files";
import { googleDriveTokenCookie } from "@/lib/google-drive/oauth";

export async function GET() {
  const member = await currentMember();
  if (!member.ok) return Response.json({ error: "認証が必要です。" }, { status: member.status });
  const accessToken = (await cookies()).get(googleDriveTokenCookie)?.value;
  if (!accessToken) return Response.json({ error: "Google Driveを接続してください。" }, { status: 401 });
  try {
    const files = await listAllGoogleDriveFiles(fetch, accessToken);
    return Response.json({ files }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Google Drive file listing failed", error);
    return Response.json({ error: "Google Driveの資料一覧を取得できません。" }, { status: 502 });
  }
}
