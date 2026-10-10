import { test, expect, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { localClients } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";
import type { MaterialInsert } from "../../src/types/database";
const { admin } = localClients();
async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill("member@example.test");
  await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("学びのつづき");
}
async function create(rows: Partial<MaterialInsert>[]) {
  const author = (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((u) => u.email === "member@example.test")!.id;
  const materials = rows.map((row) => ({ id: randomUUID(), title: "閲覧テスト", file_url: `https://example.test/${randomUUID()}.pdf`, file_type: "pdf" as const, category_id: "reference", source_status: "verified" as const, created_by: author, updated_by: author, ...row }));
  const ids = materials.map((row) => row.id);
  expect((await admin.from("access_resources").insert(ids.map((id) => ({ id, visibility: "members" as const })))).error).toBeNull();
  expect((await admin.from("materials").insert(materials)).error).toBeNull();
  return { materials, async clean() { await admin.from("materials").delete().in("id", ids); await admin.from("access_resources").delete().in("id", ids); } };
}

test("Drive資料を日本語とファイル形式で検索し、空結果から条件をクリアできる", async ({ page }) => {
  const requests: URL[] = [];
  await page.route("**/api/google-drive/files?*", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    const files = url.searchParams.get("q") === "機械学習" ? [{
      id: "fixture-drive-file", name: "機械学習の勉強会.pdf", mimeType: "application/pdf",
      webViewLink: "https://drive.google.com/file/d/fixture-drive-file/view", modifiedTime: null,
    }] : [];
    await route.fulfill({ json: { files } });
  });
  await login(page); await page.goto("/app/materials");
  const form = page.getByRole("form", { name: "取得済みDrive資料の検索" });
  await expect(form).toBeVisible();
  expect(requests).toHaveLength(0);
  await form.getByLabel("キーワード", { exact: true }).fill("  機械学習  ");
  await form.getByLabel("ファイル形式").selectOption("pdf");
  await form.getByRole("button", { name: "検索する", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("1件");
  expect(requests[0].searchParams.get("q")).toBe("機械学習");
  expect(requests[0].searchParams.get("type")).toBe("pdf");
  const result = page.getByRole("link", { name: "機械学習の勉強会.pdf" });
  await expect(result).toHaveAttribute("href", "https://drive.google.com/file/d/fixture-drive-file/view");
  await expect(result).toHaveAttribute("rel", "noopener noreferrer");
  await expect(result).toHaveAttribute("target", "_blank");
  await form.getByLabel("キーワード", { exact: true }).fill("該当しない資料");
  await form.getByRole("button", { name: "検索する", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("0件");
  await expect(page.getByText("該当する資料はありません。", { exact: true })).toBeVisible();
  await form.getByRole("button", { name: "条件をクリア" }).click();
  await expect(form.getByLabel("キーワード", { exact: true })).toHaveValue("");
  await expect(form.getByLabel("ファイル形式")).toHaveValue("");
  await expect(page.getByRole("status")).toHaveCount(0);
  await form.getByRole("button", { name: "検索する", exact: true }).click();
  expect(requests).toHaveLength(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("Drive検索の通信失敗後に再試行でき、同期の進捗と完了を表示する", async ({ page }) => {
  let attempts = 0;
  let polls = 0;
  await page.route("**/api/google-drive/files?*", async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === "POST") {
      expect(url.searchParams.get("refresh")).toBe("1");
      return route.fulfill({ status: 202, json: { jobId: "fixture-job" } });
    }
    if (url.searchParams.has("jobId")) {
      expect(url.searchParams.get("jobId")).toBe("fixture-job");
      polls++;
      return route.fulfill({ json: { status: polls === 1 ? "running" : "completed", fileCount: 3 } });
    }
    attempts++;
    if (attempts === 1) return route.abort("failed");
    return route.fulfill({ json: { files: [] } });
  });
  await login(page); await page.goto("/app/materials");
  const form = page.getByRole("form", { name: "取得済みDrive資料の検索" });
  await form.getByLabel("キーワード", { exact: true }).fill("資料");
  await form.getByRole("button", { name: "検索する", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(form.getByLabel("キーワード", { exact: true })).toHaveValue("資料");
  await form.getByRole("button", { name: "検索する", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("0件");
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await form.getByRole("button", { name: "条件をクリア" }).click();
  await page.getByRole("button", { name: "資料を再同期", exact: true }).click();
  await expect(page.getByRole("button", { name: "同期中…" })).toBeDisabled();
  await expect(page.getByRole("status")).toContainText("3件取得");
  await expect(page.getByRole("status")).toContainText("資料の同期が完了しました（3件）");
  await expect(page.getByRole("button", { name: "資料を再同期", exact: true })).toBeEnabled();
});

test("Drive APIは未認証を拒否し、Drive未接続の会員に接続を案内する", async ({ page }) => {
  expect((await page.request.get("/api/google-drive/files?q=資料")).status()).toBe(401);
  expect((await page.request.post("/api/google-drive/files?refresh=1")).status()).toBe(401);
  await login(page); await page.goto("/app/materials");
  await expect(page.getByRole("link", { name: "Google Driveに接続" })).toHaveAttribute("href", "/api/google-drive/connect");
  await page.getByRole("button", { name: "資料を再同期", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("先にGoogle Driveへ接続してください。");
  await expect(page.getByRole("button", { name: "資料を再同期", exact: true })).toBeEnabled();
});

test("資料種類別の導線を表示し、外部リンクは権限確認後だけ返す。レスポンスを共有キャッシュしない", async ({ page }) => {
  const fixture = await create([
    { title: "外部PDF", file_type: "pdf" },
    { title: "Colab資料", file_type: "colab", file_url: `https://colab.research.google.com/drive/${randomUUID()}` },
    { title: "YouTube資料", file_type: "youtube", file_url: `https://www.youtube.com/watch?v=${randomUUID()}` },
    { title: "その他の資料", file_type: "other" },
  ]);
  try {
    const unauthenticated = await page.request.get(`/api/materials/${fixture.materials[0].id}/source`, { maxRedirects: 0 });
    expect(unauthenticated.status()).toBe(401); expect(unauthenticated.headers().location).toBeUndefined();
    await login(page);
    for (const material of fixture.materials) {
      const response = await page.goto(`/app/materials/${material.id}`);
      expect(response!.headers()["cache-control"]).toContain("no-store");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(material.title);
      await expect(page.getByRole("link", { name: /新しいタブ/ })).toHaveAttribute("rel", "noopener noreferrer");
      const source = await page.request.get(`/api/materials/${material.id}/source?url=https://evil.test/`, { maxRedirects: 0 });
      expect(source.status()).toBe(303); expect(source.headers().location).toBe(material.file_url);
      expect(source.headers()["cache-control"]).toContain("no-store");
      const preview = await page.request.get(`/api/materials/${material.id}/source?mode=preview`);
      expect(preview.status()).toBe(409); expect(JSON.stringify(await preview.json())).not.toContain(material.file_url);
    }
    await admin.from("materials").update({ source_status: "pending" }).eq("id", fixture.materials[0].id);
    const denied = await page.request.get(`/api/materials/${fixture.materials[0].id}/source`, { maxRedirects: 0 });
    expect(denied.status()).toBe(404); expect(denied.headers().location).toBeUndefined();
  } finally { await fixture.clean(); }
});

test("プレビューは操作時だけ読み込み、埋め込み拒否の代替表示と閲覧許可回収を扱う", async ({ page }) => {
  const fixture = await create([{ title: "プレビュー検証資料", file_url: `https://drive.google.com/file/d/test-${randomUUID()}/view` }]);
  const material = fixture.materials[0]; let externalRequests = 0;
  await page.route("https://drive.google.com/**", async (route) => {
    externalRequests++;
    await route.fulfill({ status: 403, contentType: "text/html", headers: { "Content-Security-Policy": "frame-ancestors 'none'" }, body: "Preview unavailable" });
  });
  try {
    await login(page); await page.goto(`/app/materials/${material.id}`);
    await expect(page.locator("iframe")).toHaveCount(0); expect(externalRequests).toBe(0);
    await page.getByRole("button", { name: "PDFプレビューを表示" }).click();
    await expect(page.getByTitle("資料のPDFプレビュー")).toBeVisible();
    await expect.poll(() => externalRequests).toBe(1);
    await expect(page.getByText(/埋め込み不可・リンク切れ・権限不足/)).toBeVisible();
    await expect(page.getByRole("link", { name: /資料を別タブで開く/ })).toBeVisible();
    await page.getByRole("button", { name: "プレビューを閉じる" }).click();
    await admin.from("access_resources").update({ visibility: "confidential" }).eq("id", material.id);
    await page.getByRole("button", { name: "PDFプレビューを表示" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("プレビューを利用できません");
    await expect(page.locator("iframe")).toHaveCount(0); expect(externalRequests).toBe(1);
    const source = await page.request.get(`/api/materials/${material.id}/source`, { maxRedirects: 0 });
    expect(source.status()).toBe(404); expect(source.headers().location).toBeUndefined();
    expect(await source.text()).not.toContain(material.file_url);
    await page.reload(); await expect(page.getByRole("heading", { name: "この資料を利用できません" })).toBeVisible();
  } finally { await fixture.clean(); }
});
