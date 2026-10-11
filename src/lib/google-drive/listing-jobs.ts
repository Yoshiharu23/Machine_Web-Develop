import "server-only";
import { randomUUID } from "node:crypto";
import { GoogleDriveListingError, listAllGoogleDriveFiles } from "./files";
import { readCachedGoogleDriveFiles, writeCachedGoogleDriveFiles } from "./listing-cache";
import type { GoogleDriveFile } from "./files-core";

type DriveListingJob = {
  id: string;
  memberId: string;
  status: "running" | "completed" | "failed";
  files: GoogleDriveFile[];
  foldersProcessed: number;
  startedAt: number;
  error: string | null;
};

const jobs = new Map<string, DriveListingJob>();
const jobLifetimeMs = 30 * 60 * 1000;

function removeExpiredJobs() {
  const expiresBefore = Date.now() - jobLifetimeMs;
  for (const [id, job] of jobs) {
    if (job.startedAt < expiresBefore) jobs.delete(id);
  }
}

export async function startGoogleDriveListingJob(memberId: string, accessToken: string, forceRefresh = false) {
  removeExpiredJobs();
  const existing = [...jobs.values()].find((job) => job.memberId === memberId && job.status === "running");
  if (existing) return existing;
  if (!forceRefresh) {
    let cachedFiles: GoogleDriveFile[] = [];
    try {
      cachedFiles = await readCachedGoogleDriveFiles();
    } catch (error) {
      console.error("Google Drive listing cache read failed", error);
    }
    if (cachedFiles.length > 0) {
      const cachedJob: DriveListingJob = {
        id: randomUUID(), memberId, status: "completed", files: cachedFiles,
        foldersProcessed: 0, startedAt: Date.now(), error: null,
      };
      jobs.set(cachedJob.id, cachedJob);
      return cachedJob;
    }
  }

  const job: DriveListingJob = {
    id: randomUUID(),
    memberId,
    status: "running",
    files: [],
    foldersProcessed: 0,
    startedAt: Date.now(),
    error: null,
  };
  jobs.set(job.id, job);

  void listAllGoogleDriveFiles(fetch, accessToken, (progress) => {
    job.foldersProcessed = progress.foldersProcessed;
    job.files = progress.files;
  }).then((files) => {
    job.files = files;
    return writeCachedGoogleDriveFiles(files);
  }).then(() => {
    job.status = "completed";
  }).catch((error: unknown) => {
    console.error("Google Drive listing job failed", error);
    job.status = "failed";
    job.error = error instanceof GoogleDriveListingError && error.status === 401
      ? "Google Driveの認証が期限切れです。もう一度接続してください。"
      : error instanceof GoogleDriveListingError && error.status === 403
        ? "共有ドライブまたは対象フォルダへの権限がありません。Googleアカウントの権限を確認してください。"
        : error instanceof GoogleDriveListingError && error.status === 429
          ? "Google Driveへのアクセスが集中しています。しばらく待ってから再試行してください。"
          : error instanceof Error && (
            error.message === "Supabase service role configuration is missing."
          )
            ? "同期結果を保存できません。SUPABASE_SERVICE_ROLE_KEYを本番環境のサーバー側環境変数に設定してください。"
            : error instanceof Error && (
              error.message.startsWith("Google Drive cache write failed:")
              || error.message.startsWith("Google Drive cache cleanup failed:")
            )
              ? "同期結果を保存できません。Supabaseの設定とマイグレーションを確認してから再同期してください。"
            : "Google Driveの資料一覧を取得できませんでした.";
  });

  return job;
}

export function getGoogleDriveListingJob(memberId: string, jobId: string) {
  removeExpiredJobs();
  const job = jobs.get(jobId);
  if (!job || job.memberId !== memberId) return null;
  return job;
}

export function toGoogleDriveListingJobResponse(job: DriveListingJob) {
  return {
    jobId: job.id,
    status: job.status,
    files: job.status === "completed" ? job.files : [],
    foldersProcessed: job.foldersProcessed,
    fileCount: job.files.length,
    error: job.error,
  };
}
