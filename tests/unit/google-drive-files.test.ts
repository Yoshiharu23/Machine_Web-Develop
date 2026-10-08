import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGoogleDriveFilesUrl, parseGoogleDriveFilesResponse } from "../../src/lib/google-drive/files-core.ts";

test("共有ドライブのファイル一覧URLは対象ドライブとフォルダに固定する", () => {
  const url = new URL(buildGoogleDriveFilesUrl("drive-id-12345", "folder-id-12345", "next-token"));
  assert.equal(url.origin, "https://www.googleapis.com");
  assert.equal(url.searchParams.get("driveId"), "drive-id-12345");
  assert.equal(url.searchParams.get("includeItemsFromAllDrives"), "true");
  assert.equal(url.searchParams.get("pageToken"), "next-token");
  assert.match(url.searchParams.get("q") ?? "", /folder-id-12345/);
});

test("Driveファイル一覧の応答をアプリ内モデルへ変換する", () => {
  const result = parseGoogleDriveFilesResponse({
    files: [{ id: "file-12345", name: "資料.pdf", mimeType: "application/pdf", webViewLink: "https://drive.google.com/file/d/file-12345/view", modifiedTime: "2026-10-08T00:00:00Z", version: "7", trashed: false }],
    nextPageToken: "next",
  });
  assert.deepEqual(result.files[0], {
    id: "file-12345", name: "資料.pdf", mimeType: "application/pdf",
    webViewLink: "https://drive.google.com/file/d/file-12345/view",
    modifiedTime: "2026-10-08T00:00:00Z", version: "7", trashed: false,
  });
  assert.equal(result.nextPageToken, "next");
});

test("不完全なDriveファイル応答を拒否する", () => {
  assert.throws(() => parseGoogleDriveFilesResponse({ files: [{ id: "missing-name" }] }));
  assert.throws(() => parseGoogleDriveFilesResponse({ files: "invalid" }));
});
