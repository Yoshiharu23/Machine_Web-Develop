import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { GoogleDriveFile } from "./files-core";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) throw new Error("Supabase service role configuration is missing.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000) }) },
  });
}

function scope() {
  const driveId = process.env.GOOGLE_DRIVE_SHARED_DRIVE_ID?.trim();
  const rootFolderId = process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || null;
  if (!driveId) throw new Error("Google Drive shared drive is not configured.");
  return { driveId, rootFolderId };
}

export async function readCachedGoogleDriveFiles(): Promise<GoogleDriveFile[]> {
  const { driveId, rootFolderId } = scope();
  const client = adminClient();
  const query = client.from("google_drive_listing_files").select("drive_file_id,name,mime_type,web_view_link,modified_time,drive_version").eq("drive_id", driveId);
  const scoped = query.eq("root_folder_id", rootFolderId ?? "");
  const { data, error } = await scoped.order("modified_time", { ascending: false, nullsFirst: false });
  if (error) throw new Error(`Google Drive cache read failed: ${error.message}`);
  return data.map((file) => ({
    id: file.drive_file_id, name: file.name, mimeType: file.mime_type,
    webViewLink: file.web_view_link, modifiedTime: file.modified_time,
    version: file.drive_version, trashed: false,
  }));
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/gu, "\\$&");
}

export async function searchCachedGoogleDriveFiles(keyword: string, mimeTypes: string[] = []): Promise<GoogleDriveFile[]> {
  const { driveId, rootFolderId } = scope();
  // The route authenticates the active member before calling this function.
  // Use the same server-only client as sync so production RLS/session differences
  // cannot hide rows that were just written by the service role.
  const client = adminClient();
  const pattern = `%${escapeLike(keyword)}%`;
  let query = client.from("google_drive_listing_files")
    .select("drive_file_id,name,mime_type,web_view_link,modified_time,drive_version")
    .eq("drive_id", driveId)
    .eq("root_folder_id", rootFolderId ?? "")
    .or(`name.ilike.${pattern},mime_type.ilike.${pattern}`);
  if (mimeTypes.length > 0) query = query.in("mime_type", mimeTypes);
  const { data, error } = await query.order("modified_time", { ascending: false, nullsFirst: false }).limit(50);
  if (error) throw new Error(`Google Drive cache search failed: ${error.message}`);
  return data.map((file) => ({
    id: file.drive_file_id, name: file.name, mimeType: file.mime_type,
    webViewLink: file.web_view_link, modifiedTime: file.modified_time,
    version: file.drive_version, trashed: false,
  }));
}

export async function writeCachedGoogleDriveFiles(files: GoogleDriveFile[]): Promise<void> {
  const { driveId, rootFolderId } = scope();
  const client = adminClient();
  const rows = files.map((file) => ({
    drive_id: driveId, root_folder_id: rootFolderId ?? "", drive_file_id: file.id, name: file.name,
    mime_type: file.mimeType, web_view_link: file.webViewLink, modified_time: file.modifiedTime,
    drive_version: file.version, synced_at: new Date().toISOString(),
  }));
  const { error: upsertError } = rows.length
    ? await client.from("google_drive_listing_files").upsert(rows, { onConflict: "drive_id,root_folder_id,drive_file_id" })
    : { error: null };
  if (upsertError) throw new Error(`Google Drive cache write failed: ${upsertError.message}`);
  const keepIds = files.map((file) => file.id);
  const scoped = client.from("google_drive_listing_files")
    .select("drive_file_id")
    .eq("drive_id", driveId)
    .eq("root_folder_id", rootFolderId ?? "");
  const { data: existing, error: existingError } = await scoped;
  if (existingError) throw new Error(`Google Drive cache cleanup failed: ${existingError.message}`);
  const keep = new Set(keepIds);
  const staleIds = existing.map((file) => file.drive_file_id).filter((id) => !keep.has(id));
  const batchSize = 50;
  for (let index = 0; index < staleIds.length; index += batchSize) {
    const batch = staleIds.slice(index, index + batchSize);
    const { error: deleteError } = await client.from("google_drive_listing_files")
      .delete()
      .eq("drive_id", driveId)
      .eq("root_folder_id", rootFolderId ?? "")
      .in("drive_file_id", batch);
    if (deleteError) throw new Error(`Google Drive cache cleanup failed: ${deleteError.message}`);
  }
}
