import { test } from "node:test";
import assert from "node:assert/strict";
import { libraryUrl, parseLibraryFilters, pdfPreviewUrl } from "../../src/features/materials/library.ts";
import { googleDriveFileId, googleDrivePreviewUrl } from "../../src/features/materials/google-drive.ts";

test("Google Drive資料のファイルIDとプレビューURLを共通処理する", () => {
  const raw = "https://docs.google.com/document/d/fixture-file-12345/edit?resourcekey=0-demo";
  assert.equal(googleDriveFileId(raw), "fixture-file-12345");
  assert.equal(googleDrivePreviewUrl(raw), "https://drive.google.com/file/d/fixture-file-12345/preview?resourcekey=0-demo");
});

test("複合検索の条件・年度なし・ページURLを検証する", () => {
  const parsed = parseLibraryFilters({ q: " 日本語 ", department: "finance", year: "なし", category: "study", tag: "分析", sort: "oldest", page: "2" });
  assert.ok(parsed.ok); assert.equal(parsed.filters.year, "none"); assert.equal(parsed.filters.q, "日本語");
  const url = new URL(libraryUrl(parsed.filters, 3), "https://example.test");
  assert.equal(url.searchParams.get("page"), "3"); assert.equal(url.searchParams.get("tag"), "分析");
  for (const query of [{ q: ["a", "b"] }, { q: "x".repeat(101) }, { q: "\0" }, { department: "unknown" }, { year: "1899" }, { year: "2026.5" }, { tag: "x".repeat(41) }, { sort: "random" }, { page: "0" }, { page: "10001" }, { page: "NaN" }]) assert.equal(parseLibraryFilters(query).ok, false);
});
test("PDFプレビューは固定のDrive URLだけを生成し、任意の埋め込みを拒否する", () => {
  const good = "https://drive.google.com/file/d/fixture-pdf-12345/view?resourcekey=0-demo&ignored=bad";
  assert.equal(pdfPreviewUrl("pdf", good), "https://drive.google.com/file/d/fixture-pdf-12345/preview?resourcekey=0-demo");
  for (const raw of ["javascript:alert(1)", "https://drive.google.com.evil.test/file/d/fixture-pdf-12345/view", "https://user:secret@drive.google.com/file/d/fixture-pdf-12345/view", "https://drive.google.com:8443/file/d/fixture-pdf-12345/view", "https://example.test/file.pdf", "https://drive.google.com/unknown"]) assert.equal(pdfPreviewUrl("pdf", raw), null);
  assert.equal(pdfPreviewUrl("other", good), null);
});
