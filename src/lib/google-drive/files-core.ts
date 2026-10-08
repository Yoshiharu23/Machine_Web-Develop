export type GoogleDriveFile = {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string | null;
  modifiedTime: string | null;
  version: string | null;
  trashed: boolean;
};

export type GoogleDriveMaterialCandidate = {
  driveFileId: string;
  title: string;
  fileUrl: string;
  fileType: "pdf" | "other";
  mimeType: string;
  modifiedTime: string | null;
  driveRevision: string | null;
};

type GoogleDriveFilesResponse = {
  files?: unknown;
  nextPageToken?: unknown;
};

const driveFilesEndpoint = "https://www.googleapis.com/drive/v3/files";
export const googleDriveFolderMimeType = "application/vnd.google-apps.folder";

export function buildGoogleDriveFilesUrl(
  driveId: string,
  folderId: string | null,
  pageToken?: string,
): string {
  const url = new URL(driveFilesEndpoint);
  const parent = folderId ? `'${folderId}' in parents and ` : "";
  url.searchParams.set("q", `${parent}trashed = false`);
  url.searchParams.set("corpora", "drive");
  url.searchParams.set("driveId", driveId);
  url.searchParams.set("includeItemsFromAllDrives", "true");
  url.searchParams.set("supportsAllDrives", "true");
  url.searchParams.set("pageSize", "1000");
  url.searchParams.set("orderBy", "modifiedTime desc");
  url.searchParams.set("fields", "nextPageToken,files(id,name,mimeType,webViewLink,modifiedTime,version,trashed)");
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  return url.href;
}

function parseFile(value: unknown): GoogleDriveFile | null {
  if (!value || typeof value !== "object") return null;
  const file = value as Record<string, unknown>;
  if (typeof file.id !== "string" || typeof file.name !== "string" || typeof file.mimeType !== "string") return null;
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    webViewLink: typeof file.webViewLink === "string" ? file.webViewLink : null,
    modifiedTime: typeof file.modifiedTime === "string" ? file.modifiedTime : null,
    version: typeof file.version === "string" ? file.version : null,
    trashed: file.trashed === true,
  };
}

export function parseGoogleDriveFilesResponse(value: unknown): { files: GoogleDriveFile[]; nextPageToken: string | null } {
  if (!value || typeof value !== "object") throw new Error("Google Drive files response is invalid.");
  const body = value as GoogleDriveFilesResponse;
  if (!Array.isArray(body.files)) throw new Error("Google Drive files response is invalid.");
  const files = body.files.map(parseFile);
  if (files.some((file) => file === null)) throw new Error("Google Drive file metadata is invalid.");
  return {
    files: files as GoogleDriveFile[],
    nextPageToken: typeof body.nextPageToken === "string" ? body.nextPageToken : null,
  };
}

export function toMaterialCandidate(file: GoogleDriveFile): GoogleDriveMaterialCandidate | null {
  if (file.trashed || !file.webViewLink) return null;
  let fileUrl: URL;
  try {
    fileUrl = new URL(file.webViewLink);
  } catch {
    return null;
  }
  if (fileUrl.protocol !== "https:" || !["drive.google.com", "docs.google.com"].includes(fileUrl.hostname)) return null;
  const pathMatch = fileUrl.hostname === "drive.google.com"
    ? /^\/file\/d\/([A-Za-z0-9_-]{10,})\/(?:view|preview)$/u.exec(fileUrl.pathname)
    : /^\/document\/d\/([A-Za-z0-9_-]{10,})\/(?:edit|view)$/u.exec(fileUrl.pathname);
  if (!pathMatch || pathMatch[1] !== file.id) return null;
  return {
    driveFileId: file.id,
    title: file.name,
    fileUrl: fileUrl.href,
    fileType: file.mimeType === "application/pdf" ? "pdf" : "other",
    mimeType: file.mimeType,
    modifiedTime: file.modifiedTime,
    driveRevision: file.version,
  };
}
