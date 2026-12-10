import { expect, test } from "@playwright/test";

test("動きを減らす設定で、写真と本文を演出なしで閲覧できる", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("経済を読む。モデルを理解する。自分でつくる。");
  const photo = page.getByRole("img", { name: "マイクを手に話すサークルのメンバー" });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.locator("#departments-title").scrollIntoViewIfNeeded();
  await expect(page.locator("#departments-title")).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
  await expect(page.getByRole("link", { name: "ファイナンスを知る" })).toBeVisible();
});

test("JavaScriptを無効にしても公開の本文と部門リンクが使える", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("#hero-title")).toBeVisible();
    await page.getByRole("link", { name: "ファイナンスを知る" }).click();
    await expect(page).toHaveURL(/\/departments\/finance$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ファイナンス");
  } finally { await context.close(); }
});
