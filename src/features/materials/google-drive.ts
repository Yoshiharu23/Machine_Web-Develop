const driveFilePath = /^\/file\/d\/([A-Za-z0-9_-]{10,})\/(?:view|preview)$/u;
const docsFilePath = /^\/document\/d\/([A-Za-z0-9_-]{10,})\/(?:edit|view)$/u;

export function googleDriveFileId(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (url.hostname === "drive.google.com") return url.pathname.match(driveFilePath)?.[1] ?? null;
    if (url.hostname === "docs.google.com") return url.pathname.match(docsFilePath)?.[1] ?? null;
    return null;
  } catch {
    return null;
  }
}

export function googleDrivePreviewUrl(raw: string): string | null {
  const fileId = googleDriveFileId(raw);
  if (!fileId) return null;
  try {
    const source = new URL(raw);
    const preview = new URL(`https://drive.google.com/file/d/${fileId}/preview`);
    const resourceKey = source.searchParams.get("resourcekey");
    if (resourceKey && /^[A-Za-z0-9_-]{1,200}$/u.test(resourceKey)) preview.searchParams.set("resourcekey", resourceKey);
    return preview.href;
  } catch {
    return null;
  }
}
