import "server-only";
import {
  buildGoogleDriveFilesUrl,
  parseGoogleDriveFilesResponse,
  type GoogleDriveFile,
} from "./files-core";

function config() {
  const driveId = process.env.GOOGLE_DRIVE_SHARED_DRIVE_ID?.trim();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || null;
  if (!driveId) throw new Error("Google Drive connection is not configured.");
  if (!/^[A-Za-z0-9_-]{10,}$/u.test(driveId) || (folderId !== null && !/^[A-Za-z0-9_-]{10,}$/u.test(folderId))) {
    throw new Error("Google Drive ID configuration is invalid.");
  }
  return { driveId, folderId };
}

export async function listGoogleDriveFiles(
  pageToken?: string,
  fetchImpl: typeof fetch = fetch,
  accessToken = process.env.GOOGLE_DRIVE_ACCESS_TOKEN?.trim(),
): Promise<{ files: GoogleDriveFile[]; nextPageToken: string | null }> {
  const { driveId, folderId } = config();
  if (!accessToken) throw new Error("Google Drive access token is not configured.");
  const response = await fetchImpl(buildGoogleDriveFilesUrl(driveId, folderId, pageToken), {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Google Drive file listing failed (${response.status}).`);
  return parseGoogleDriveFilesResponse(await response.json());
}

export async function listAllGoogleDriveFiles(
  fetchImpl: typeof fetch = fetch,
  accessToken = process.env.GOOGLE_DRIVE_ACCESS_TOKEN?.trim(),
): Promise<GoogleDriveFile[]> {
  const files: GoogleDriveFile[] = [];
  let pageToken: string | undefined;
  do {
    const page = await listGoogleDriveFiles(pageToken, fetchImpl, accessToken);
    files.push(...page.files);
    pageToken = page.nextPageToken ?? undefined;
  } while (pageToken);
  return files;
}

export type { GoogleDriveFile } from "./files-core";
