import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGoogleDriveFilesUrl, parseGoogleDriveFilesResponse, toMaterialCandidate } from "../../src/lib/google-drive/files-core.ts";

test("共有ドライブのファイル一覧URLは対象ドライブとフォルダに固定する", () => {
  const url = new URL(buildGoogleDriveFilesUrl("drive-id-12345", "folder-id-12345", "next-token"));
  assert.equal(url.origin, "https://www.googleapis.com");
  assert.equal(url.searchParams.get("driveId"), "drive-id-12345");
  assert.equal(url.searchParams.get("includeItemsFromAllDrives"), "true");
  assert.equal(url.searchParams.get("pageSize"), "1000");
  assert.equal(url.searchParams.get("pageToken"), "next-token");
  assert.match(url.searchParams.get("q") ?? "", /folder-id-12345/);
});

test("サブフォルダを指定した一覧URLは親フォルダ条件を含める", () => {
  const url = new URL(buildGoogleDriveFilesUrl("drive-id-12345", "nested-folder-12345"));
  assert.equal(url.searchParams.get("q"), "'nested-folder-12345' in parents and trashed = false");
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

test("Driveファイルを資料同期候補へ変換し、対象外URLと削除済みファイルを除外する", () => {
  const file = { id: "file-12345", name: "資料.pdf", mimeType: "application/pdf", webViewLink: "https://drive.google.com/file/d/file-12345/view", modifiedTime: null, version: "2", trashed: false };
  assert.deepEqual(toMaterialCandidate(file), {
    driveFileId: "file-12345", title: "資料.pdf", fileUrl: file.webViewLink,
    fileType: "pdf", mimeType: "application/pdf", modifiedTime: null, driveRevision: "2",
  });
  assert.equal(toMaterialCandidate({ ...file, webViewLink: "https://example.test/file.pdf" }), null);
  assert.equal(toMaterialCandidate({ ...file, trashed: true }), null);
  assert.equal(toMaterialCandidate({ ...file, webViewLink: "https://drive.google.com/file/d/another-file-12345/view" }), null);
});
