import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { localClients } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";

const { admin } = localClients();
const origin = "http://127.0.0.1:3100";
async function login(page: Page, email = "operator@example.test") {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("学びのつづき");
}
async function clean(id: string) {
  await admin.from("materials").delete().eq("id", id);
  await admin.from("access_resources").delete().eq("id", id);
}
function command() {
  return { request_id: randomUUID(), target_id: randomUUID(), operation: "create", expected_revision: 0,
    metadata: { title: "API検証", description: "", file_url: `https://example.test/${randomUUID()}.pdf`, file_type: "pdf", academic_year: null, category_id: "other", tags: [], department_ids: [], managed_department_id: "app-development" },
    visibility: "members", reason: "架空データのテスト" };
}

test("担当資料の登録・編集・非表示・復元と、確認待ちの案内", async ({ page }) => {
  await login(page);
  await page.goto("/app/manage/materials/new");
  await page.getByLabel("タイトル", { exact: true }).fill("画面から登録した架空資料");
  await page.getByLabel("資料のURL").fill(`https://example.test/${randomUUID()}.pdf`);
  await page.getByLabel("更新理由").fill("画面操作の確認");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "登録内容を保存" }).click();
  await expect(page).toHaveURL(/\/app\/manage\/materials\/[a-f0-9-]+\?saved=1/);
  const id = new URL(page.url()).pathname.split("/").at(-1)!;
  try {
    await expect(page.getByText("接続確認待ち", { exact: true })).toBeVisible();
    await page.getByLabel("タイトル", { exact: true }).fill("編集済みの架空資料");
    await page.getByLabel("更新理由").fill("タイトルの変更");
    await page.getByRole("button", { name: "変更を保存" }).click();
    await expect.poll(async () => (await admin.from("materials").select("revision").eq("id", id).single()).data?.revision).toBe(2);
    await expect(page.getByLabel("更新理由")).toHaveValue("");
    await page.getByLabel("非表示にする理由").fill("整理のため");
    await page.getByRole("button", { name: "非表示にする", exact: true }).click();
    await expect(page.getByText("非表示", { exact: true })).toBeVisible();
    await expect(page.getByLabel("タイトル", { exact: true })).toHaveCount(0);
    await page.getByLabel("復元理由").fill("整理が完了したため");
    await page.getByRole("button", { name: "復元する", exact: true }).click();
    await expect(page.getByLabel("タイトル", { exact: true })).toHaveValue("編集済みの架空資料");
    await expect(page.getByText("接続確認待ち", { exact: true })).toBeVisible();
    expect((await admin.from("materials").select("revision,source_status").eq("id", id).single()).data).toEqual({ revision: 4, source_status: "pending" });
  } finally { await clean(id); }
});

test("入力エラー・応答不明でも入力を保持し、同じ送信IDで安全に再送する", async ({ page }) => {
  await login(page);
  await page.goto("/app/manage/materials/new");
  await page.getByLabel("タイトル", { exact: true }).fill("再送する架空資料");
  await page.getByLabel("資料のURL").fill("http://example.test/not-https");
  await page.getByLabel("更新理由").fill("再送のテスト");
  await page.getByRole("button", { name: "登録内容を保存" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("HTTPS");
  await expect(page.getByRole("main").getByRole("alert")).toBeFocused();
  await expect(page.getByLabel("タイトル", { exact: true })).toHaveValue("再送する架空資料");
  await page.getByLabel("資料のURL").fill(`https://example.test/${randomUUID()}.pdf`);
  const sent: { request_id: string; target_id: string }[] = [];
  await page.route("**/api/material-management", async (route) => {
    sent.push(route.request().postDataJSON());
    if (sent.length === 1) { await route.fetch(); await route.abort("failed"); } else await route.continue();
  });
  let id = "";
  try {
    await page.getByRole("button", { name: "登録内容を保存" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("保存結果を確認できません");
    id = sent[0].target_id;
    await page.getByRole("button", { name: "登録内容を保存" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`/app/manage/materials/${id}`));
    expect(sent).toHaveLength(2);
    expect(sent[0].request_id).toBe(sent[1].request_id);
    expect((await admin.from("material_audit").select("id").eq("material_id", id).eq("outcome", "success")).data).toHaveLength(1);
  } finally { if (id || sent[0]?.target_id) await clean(id || sent[0].target_id); }
});

test("管理APIの未認証・一般会員・担当外・改ざん・競合・異なるOriginを拒否", async ({ page }) => {
  const payload = command();
  const post = (data: unknown = payload, source = origin) => page.request.post("/api/material-management", { data, headers: { Origin: source } });
  expect((await post()).status()).toBe(401);
  await login(page, "member@example.test");
  expect((await post()).status()).toBe(403);
  await page.goto("/app/manage/materials/new");
  await expect(page.getByRole("heading", { name: "このページを利用する権限がありません。" })).toBeVisible();
  await login(page);
  expect((await post(payload, "https://example.test")).status()).toBe(403);
  expect((await post({ ...payload, metadata: { ...payload.metadata, managed_department_id: "finance" } })).status()).toBe(403);
  expect((await post({ ...payload, actor_id: randomUUID() })).status()).toBe(400);
  expect((await post({ ...payload, metadata: { ...payload.metadata, file_url: "javascript:alert(1)" } })).status()).toBe(400);
  try {
    expect((await post()).status()).toBe(200);
    expect((await post({ ...payload, request_id: randomUUID(), operation: "update", expected_revision: 0 })).status()).toBe(409);
    await page.goto(`/app/manage/materials/${randomUUID()}`);
    await expect(page.getByRole("heading", { name: "この資料を利用できません" })).toBeVisible();
  } finally { await clean(payload.target_id); }
});
