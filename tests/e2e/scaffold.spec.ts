import { expect, test } from "@playwright/test";

test("公開入口からログインへ移動し、ホームへ戻れる", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/Machine Economics/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("学びを、つなぐ。");
  await page.getByRole("link", { name: "会員ログイン" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "会員ログイン" })).toBeVisible();
  await page.getByRole("link", { name: "ホームに戻る" }).click();
  await expect(page).toHaveURL("/");
  expect(errors).toEqual([]);
});

test("会員画面への未認証の直接アクセスはログインへ誘導する", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole("heading", { name: "会員ログイン" })).toBeVisible();
  await expect(page.getByRole("region", { name: "資料ライブラリ" })).toHaveCount(0);
});

test("キーボードで本文へ移動でき、画面幅からはみ出さない", async ({ page }) => {
  for (const route of ["/", "/login", "/auth/recover"]) {
    await page.goto(route);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "本文へ移動" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("存在しない画面は404を返し、ホームへ戻れる", async ({ page }) => {
  const response = await page.goto("/not-a-real-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "ページが見つかりませんでした。" })).toBeVisible();
  await page.getByRole("link", { name: "ホームに戻る" }).click();
  await expect(page).toHaveURL("/");
});
