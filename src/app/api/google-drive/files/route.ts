import { cookies } from "next/headers";
import { currentMember } from "@/lib/auth/member";
import { getGoogleDriveListingJob, startGoogleDriveListingJob, toGoogleDriveListingJobResponse } from "@/lib/google-drive/listing-jobs";
import { googleDriveTokenCookie } from "@/lib/google-drive/oauth";

async function authenticatedDriveRequest() {
  const member = await currentMember();
  if (!member.ok) return { response: Response.json({ error: "認証が必要です。" }, { status: member.status }) };
  const accessToken = (await cookies()).get(googleDriveTokenCookie)?.value;
  if (!accessToken) return { response: Response.json({ error: "Google Driveを接続してください。" }, { status: 401 }) };
  return { member, accessToken };
}

export async function POST(request: Request) {
  const auth = await authenticatedDriveRequest();
  if ("response" in auth) return auth.response;
  const forceRefresh = new URL(request.url).searchParams.get("refresh") === "1";
  const job = await startGoogleDriveListingJob(auth.member.member.id, auth.accessToken, forceRefresh);
  return Response.json(toGoogleDriveListingJobResponse(job), {
    status: 202,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: Request) {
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
