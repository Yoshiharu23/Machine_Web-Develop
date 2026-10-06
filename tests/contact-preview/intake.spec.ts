import { expect, test } from "@playwright/test";
test("フォームは必須・上限を示し、入力確認しても受付や外部送信を行わない", async ({ page }) => {
  const posts: string[] = [];
  page.on("request", request => { if (request.method() === "POST") posts.push(request.url()); });
  await page.goto("/contact/preview");
  await page.getByRole("button", { name: "入力内容を確認する" }).click();
  await expect(page.getByLabel("メールアドレス（必須）")).toBeFocused();
  await expect(page.getByText("メールアドレスを確認してください。", { exact: true })).toBeVisible();
  await page.getByLabel("メールアドレス（必須）").fill("test@example.test");
  await page.getByLabel("問い合わせ種別（必須）").selectOption("membership");
  await page.getByLabel("本文（必須）").fill("😀".repeat(3001));
  await page.getByRole("button", { name: "入力内容を確認する" }).click();
  await expect(page.getByLabel("本文（必須）")).toBeFocused();
  await page.getByLabel("本文（必須）").fill("😀".repeat(3000));
  await page.getByRole("button", { name: "入力内容を確認する" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("まだ受付は完了していません");
  expect(posts).toEqual([]);
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
