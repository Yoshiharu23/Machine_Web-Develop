import "server-only";
import {
  buildGoogleDriveFilesUrl,
  googleDriveFolderMimeType,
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
  parentFolderId: string | null | undefined = undefined,
): Promise<{ files: GoogleDriveFile[]; nextPageToken: string | null }> {
  const { driveId, folderId } = config();
  if (!accessToken) throw new Error("Google Drive access token is not configured.");
  const response = await fetchImpl(buildGoogleDriveFilesUrl(driveId, parentFolderId === undefined ? folderId : parentFolderId, pageToken), {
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
  const rootFolderId = config().folderId;
  const folders: Array<string | null> = rootFolderId ? [rootFolderId] : [null];
  const visited = new Set<string>();
  const queued = new Set<string>(rootFolderId ? [rootFolderId] : []);
  while (folders.length) {
    const folderId = folders.shift() ?? null;
    if (folderId) {
      if (visited.has(folderId)) continue;
      visited.add(folderId);
    }
    let pageToken: string | undefined;
    const pageTokens = new Set<string>();
    do {
      if (pageToken && pageTokens.has(pageToken)) {
        throw new Error(`Google Drive pagination repeated for folder ${folderId ?? "root"}.`);
      }
      if (pageToken) pageTokens.add(pageToken);
      const page = await listGoogleDriveFiles(pageToken, fetchImpl, accessToken, folderId);
      for (const file of page.files) {
        if (file.mimeType === googleDriveFolderMimeType) {
          if (!visited.has(file.id) && !queued.has(file.id)) {
            queued.add(file.id);
            folders.push(file.id);
          }
        } else {
          if (!files.some((existingFile) => existingFile.id === file.id)) files.push(file);
        }
      }
      pageToken = page.nextPageToken ?? undefined;
    } while (pageToken);
  }
  return files;
}

export type { GoogleDriveFile } from "./files-core";
