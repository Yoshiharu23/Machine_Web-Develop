import { expect, test } from "@playwright/test";

test("公開入口からログインへ移動し、ホームへ戻れる", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/Machine Economics/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("経済を読む。モデルを理解する。自分でつくる。");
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
  for (const route of ["/", "/circle", "/activities", "/departments/finance", "/departments/ai-data", "/departments/app-development", "/login", "/auth/recover", "/contact"]) {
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

test("公開・ログインの問い合わせ導線に準備中を表示し、認証エラーを読み上げ位置へ移す", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "お問い合わせ", exact: true }).click();
  await expect(page.getByRole("heading", { name: "お問い合わせ", exact: true })).toBeVisible();
  await expect(page.getByText("窓口準備中", { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await page.getByRole("main").getByRole("link", { name: "会員ログイン", exact: true }).click();
  await page.getByRole("link", { name: "お問い合わせ", exact: true }).click();
  await expect(page.getByText("窓口準備中", { exact: true })).toBeVisible();
  await page.goto("/login?message=credentials");
  await expect(page.getByRole("status")).toBeFocused();
  await expect(page.getByLabel("メールアドレス")).toHaveAttribute("type", "email");
  await expect(page.getByLabel("パスワード", { exact: true })).toHaveAttribute("type", "password");
});
