import "server-only";
import {
  buildGoogleDriveFilesUrl,
  googleDriveFolderMimeType,
  parseGoogleDriveFilesResponse,
  type GoogleDriveFile,
} from "./files-core";

export class GoogleDriveListingError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "GoogleDriveListingError";
  }
}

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
  if (!response.ok) throw new GoogleDriveListingError(response.status, `Google Drive file listing failed (${response.status}).`);
  return parseGoogleDriveFilesResponse(await response.json());
}

export async function listAllGoogleDriveFiles(
  fetchImpl: typeof fetch = fetch,
  accessToken = process.env.GOOGLE_DRIVE_ACCESS_TOKEN?.trim(),
  onProgress?: (progress: { files: GoogleDriveFile[]; foldersProcessed: number }) => void,
): Promise<GoogleDriveFile[]> {
  const files = new Map<string, GoogleDriveFile>();
  const rootFolderId = config().folderId;
  const folders: Array<string | null> = rootFolderId ? [rootFolderId] : [null];
  const visited = new Set<string>();
  const queued = new Set<string>(rootFolderId ? [rootFolderId] : []);
  const concurrency = 8;

  async function listFolder(folderId: string | null) {
    const folderFiles: GoogleDriveFile[] = [];
    let pageToken: string | undefined;
    const pageTokens = new Set<string>();
    do {
      if (pageToken && pageTokens.has(pageToken)) {
        throw new Error(`Google Drive pagination repeated for folder ${folderId ?? "root"}.`);
      }
      if (pageToken) pageTokens.add(pageToken);
      const page = await listGoogleDriveFiles(pageToken, fetchImpl, accessToken, folderId);
      folderFiles.push(...page.files);
      pageToken = page.nextPageToken ?? undefined;
    } while (pageToken);
    return folderFiles;
  }

  while (folders.length) {
    const batch: Array<string | null> = [];
    while (folders.length && batch.length < concurrency) {
      const folderId = folders.shift() ?? null;
      if (folderId && visited.has(folderId)) continue;
      if (folderId) {
        visited.add(folderId);
      }
      batch.push(folderId);
    }
    const results = await Promise.all(batch.map((folderId) => listFolder(folderId)));
    for (const folderFiles of results) {
      for (const file of folderFiles) {
        if (file.mimeType === googleDriveFolderMimeType) {
          if (!visited.has(file.id) && !queued.has(file.id)) {
            queued.add(file.id);
            folders.push(file.id);
          }
        } else {
          files.set(file.id, file);
        }
      }
      onProgress?.({ files: [...files.values()], foldersProcessed: visited.size });
    }
  }
  return [...files.values()];
}

export type { GoogleDriveFile } from "./files-core";
