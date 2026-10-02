import { expect, test, type Page } from "@playwright/test";
import { localClients } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";

const { admin } = localClients();
async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill("member@example.test");
  await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page).toHaveURL(/\/app$/);
}

test("マイページで表示名を変更しヘッダーと再ログイン後にも反映する", async ({ page }) => {
  await login(page);
  const original = (await (await page.request.get("/api/me")).json()).member;
  try {
    await page.getByRole("navigation", { name: "会員画面のナビゲーション" }).getByRole("link", { name: "マイページ", exact: true }).click();
    await expect(page.getByRole("heading", { name: "マイページ", exact: true })).toBeVisible();
    await expect(page.getByRole("navigation").getByRole("link", { name: "マイページ", exact: true })).toHaveAttribute("aria-current", "page");
    const input = page.getByLabel("ユーザーネーム（表示名）", { exact: true });
    await expect(input).toHaveValue(original.display_name);
    await input.fill("  みらい・ユーザーネーム  ");
    await page.getByRole("button", { name: "ユーザーネームを保存" }).click();
    await expect(page.getByRole("status")).toHaveText("ユーザーネームを保存しました。");
    await expect(page.getByRole("link", { name: "ユーザーネームを変更：みらい・ユーザーネーム", exact: true })).toBeVisible();
    await page.reload();
    await expect(input).toHaveValue("みらい・ユーザーネーム");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: "ログアウト" }).click();
    await login(page);
    await page.getByRole("link", { name: "ユーザーネームを変更：みらい・ユーザーネーム", exact: true }).click();
    await expect(input).toHaveValue("みらい・ユーザーネーム");
  } finally {
    await admin.from("members").update({ display_name: original.display_name }).eq("id", original.id);
  }
});

test("入力不備・通信失敗・セッション切れを案内し、入力を保持して再試行できる", async ({ page }) => {
  await login(page);
  await page.goto("/app/me");
  const original = (await (await page.request.get("/api/me")).json()).member;
  const input = page.getByLabel("ユーザーネーム（表示名）", { exact: true });
  const save = page.getByRole("button", { name: "ユーザーネームを保存" });
  try {
    await input.fill("   ");
    await save.click();
    await expect(page.getByRole("form", { name: "ユーザーネームの設定" }).getByRole("alert")).toContainText("空白だけの名前は使えません");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute("maxlength", "80");
    await page.route("**/api/me", (route) => route.request().method() === "PATCH" ? route.fulfill({ status: 503, json: { error: "temporary" } }) : route.continue());
    await input.fill("再試行する名前");
    await save.click();
    await expect(page.getByRole("form", { name: "ユーザーネームの設定" }).getByRole("alert")).toContainText("保存結果を確認できませんでした");
    await expect(input).toHaveValue("再試行する名前");
    await expect(save).toBeEnabled();
    await page.unroute("**/api/me");
    await save.click();
    await expect(page.getByRole("status")).toHaveText("ユーザーネームを保存しました。");
    await input.fill("セッション切れ時の入力");
    await page.context().clearCookies();
    await save.click();
    await expect(page.getByRole("form", { name: "ユーザーネームの設定" }).getByRole("alert")).toContainText("ログインの有効期限が切れました");
    await expect(input).toHaveValue("セッション切れ時の入力");
    await expect(page.getByRole("link", { name: "ログイン画面へ", exact: true })).toBeVisible();
  } finally {
    await admin.from("members").update({ display_name: original.display_name }).eq("id", original.id);
  }
});

test("未ログインのマイページ閲覧と停止後の表示名更新を拒否する", async ({ page }) => {
  await page.goto("/app/me");
  await expect(page).toHaveURL(/\/login$/);
  await login(page);
  const original = (await (await page.request.get("/api/me")).json()).member;
  try {
    await page.goto("/app/me");
    await admin.from("members").update({ status: "suspended" }).eq("id", original.id);
    await page.getByLabel("ユーザーネーム（表示名）", { exact: true }).fill("拒否される名前");
    await page.getByRole("button", { name: "ユーザーネームを保存" }).click();
    await expect(page.getByRole("form", { name: "ユーザーネームの設定" }).getByRole("alert")).toContainText("現在このアカウントでは変更できません");
    const stored = await admin.from("members").select("display_name").eq("id", original.id).single();
    expect(stored.data?.display_name).toBe(original.display_name);
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", original.id);
  }
});
