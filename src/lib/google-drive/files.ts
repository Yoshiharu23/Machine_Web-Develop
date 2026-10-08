import "server-only";
import {
  buildGoogleDriveFilesUrl,
  parseGoogleDriveFilesResponse,
  type GoogleDriveFile,
} from "./files-core";

function config() {
  const token = process.env.GOOGLE_DRIVE_ACCESS_TOKEN?.trim();
  const driveId = process.env.GOOGLE_DRIVE_SHARED_DRIVE_ID?.trim();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || null;
  if (!token || !driveId) throw new Error("Google Drive connection is not configured.");
  if (!/^[A-Za-z0-9_-]{10,}$/u.test(driveId) || (folderId !== null && !/^[A-Za-z0-9_-]{10,}$/u.test(folderId))) {
    throw new Error("Google Drive ID configuration is invalid.");
  }
  return { token, driveId, folderId };
}

export async function listGoogleDriveFiles(
  pageToken?: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ files: GoogleDriveFile[]; nextPageToken: string | null }> {
  const { token, driveId, folderId } = config();
  const response = await fetchImpl(buildGoogleDriveFilesUrl(driveId, folderId, pageToken), {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Google Drive file listing failed (${response.status}).`);
  return parseGoogleDriveFilesResponse(await response.json());
}

export async function listAllGoogleDriveFiles(
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleDriveFile[]> {
  const files: GoogleDriveFile[] = [];
  let pageToken: string | undefined;
  do {
    const page = await listGoogleDriveFiles(pageToken, fetchImpl);
    files.push(...page.files);
    pageToken = page.nextPageToken ?? undefined;
  } while (pageToken);
  return files;
}

export type { GoogleDriveFile } from "./files-core";
