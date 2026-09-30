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

test("日本語と部門・年度・カテゴリ・タグを組み合わせ、年度なし・空結果から戻れる", async ({ page }) => {
  await login(page); await page.goto("/app/materials");
  await expect(page.getByRole("status")).toContainText("閲覧できる資料：3件");
  await page.getByLabel("キーワード", { exact: true }).fill("勉強会");
  await page.getByLabel("部門", { exact: true }).selectOption("finance");
  await page.getByLabel("年度", { exact: true }).fill("2026");
  await page.getByLabel("カテゴリ", { exact: true }).selectOption("study");
  await page.getByRole("form", { name: "資料の検索条件" }).getByLabel("タグ", { exact: true }).fill("Python");
  await page.getByRole("button", { name: "検索する" }).click();
  await expect(page.getByRole("status")).toContainText("閲覧できる資料：1件");
  await page.getByRole("link", { name: "【架空】複数部門の勉強会" }).click();
  await expect(page.getByRole("link", { name: /Colabで開く/ })).toBeVisible();
  await page.getByRole("link", { name: "資料一覧に戻る" }).click();
  await page.getByLabel("年度", { exact: true }).fill("なし");
  await page.getByRole("button", { name: "検索する" }).click();
  await expect(page.getByRole("status")).toContainText("閲覧できる資料：1件");
  await expect(page.getByRole("link", { name: "【架空】年度共通の参考資料" })).toBeVisible();
  await page.getByLabel("キーワード", { exact: true }).fill("該当しない資料");
  await page.getByRole("button", { name: "検索する" }).click();
  await expect(page.getByRole("heading", { name: "該当する資料はありません" })).toBeVisible();
  await page.getByRole("link", { name: "条件をクリア" }).click();
  await expect(page.getByRole("status")).toContainText("閲覧できる資料：3件");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/app/materials?page=0");
  await expect(page.getByRole("heading", { name: "検索条件を確認してください" })).toBeVisible();
});

test("件数が増えてもページ間で検索条件と並び順を維持し、検索し直すと先頭に戻る", async ({ page }) => {
  const marker = `ページ検証${randomUUID()}`;
  const fixture = await create(Array.from({ length: 13 }, (_, i) => ({ title: `${marker}-${String(i).padStart(2, "0")}`, created_at: new Date(Date.UTC(2020, 0, i + 1)).toISOString() })));
  try {
    await login(page); await page.goto(`/app/materials?q=${encodeURIComponent(marker)}`);
    await expect(page.getByRole("status")).toContainText("13件");
    await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(`${marker}-12`);
    await page.getByRole("link", { name: "次のページ" }).focus(); await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toContainText("2ページ目");
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);
    await expect(page.getByLabel("キーワード", { exact: true })).toHaveValue(marker);
    await page.getByLabel("並び順", { exact: true }).selectOption("oldest");
    await page.getByRole("button", { name: "検索する" }).click();
    await expect(page.getByRole("status")).toContainText("1ページ目");
    await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText(`${marker}-00`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  } finally { await fixture.clean(); }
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
    await page.goto(`/app/materials?q=${encodeURIComponent(material.title)}`);
    await expect(page.getByRole("status")).toContainText("閲覧できる資料：0件");
  } finally { await fixture.clean(); }
});
