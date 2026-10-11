import { cookies } from "next/headers";
import { currentMember } from "@/lib/auth/member";
import { getGoogleDriveListingJob, startGoogleDriveListingJob, toGoogleDriveListingJobResponse } from "@/lib/google-drive/listing-jobs";
import { googleDriveTokenCookie } from "@/lib/google-drive/oauth";
import { searchCachedGoogleDriveFiles } from "@/lib/google-drive/listing-cache";

async function authenticatedDriveRequest() {
  const member = await currentMember();
  if (!member.ok) return { response: Response.json({ error: "認証が必要です。" }, { status: member.status }) };
  const accessToken = (await cookies()).get(googleDriveTokenCookie)?.value;
  if (!accessToken) return { response: Response.json({ error: "Google Driveを接続してください。" }, { status: 401 }) };
  return { member, accessToken };
}

export async function POST(request: Request) {
  try {
    const auth = await authenticatedDriveRequest();
    if ("response" in auth) return auth.response;
    const forceRefresh = new URL(request.url).searchParams.get("refresh") === "1";
    const job = await startGoogleDriveListingJob(auth.member.member.id, auth.accessToken, forceRefresh);
    return Response.json(toGoogleDriveListingJobResponse(job), {
      status: 202,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Google Drive listing job start failed", error);
    return Response.json({ error: "資料の同期を開始できません。設定と認証状態を確認してから再試行してください。" }, {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const keyword = searchParams.get("q")?.trim() ?? "";
  if (keyword) {
    const member = await currentMember();
    if (!member.ok) return Response.json({ error: "認証が必要です。" }, { status: member.status });
    if ([...keyword].length > 100) return Response.json({ error: "検索語は100文字以内で入力してください。" }, { status: 400 });
    try {
      const mimeTypeGroups: Record<string, string[]> = {
        pdf: ["application/pdf"],
        presentation: ["application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "application/vnd.google-apps.presentation"],
        document: ["application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.google-apps.document"],
        spreadsheet: ["application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.google-apps.spreadsheet"],
      };
      const type = searchParams.get("type") ?? "";
      if (type && !(type in mimeTypeGroups)) return Response.json({ error: "ファイル形式の指定が不正です。" }, { status: 400 });
      const files = await searchCachedGoogleDriveFiles(keyword, type ? mimeTypeGroups[type] : []);
      return Response.json({ files }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
      console.error("Google Drive cache search failed", error);
      return Response.json({ error: "取得済み資料を検索できません。初回同期と設定を確認してください。" }, { status: 503 });
    }
  }
  const auth = await authenticatedDriveRequest();
  if ("response" in auth) return auth.response;
  const jobId = new URL(request.url).searchParams.get("jobId");
  if (!jobId) return Response.json({ error: "ジョブIDが必要です。" }, { status: 400 });
  const job = getGoogleDriveListingJob(auth.member.member.id, jobId);
  if (!job) return Response.json({ error: "一覧取得ジョブが見つかりません。" }, { status: 404 });
  return Response.json(toGoogleDriveListingJobResponse(job), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
