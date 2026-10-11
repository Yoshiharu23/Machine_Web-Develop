import { test, expect } from "@playwright/test";
test("DB・Botなしで参加とDMを案内し、自動受付は開かない", async ({ page, request }, testInfo) => {
  await page.goto("/contact");
  await expect(page.getByRole("heading", { name: "Slackでお問い合わせ" })).toBeVisible();
  await expect(page.getByRole("link", { name: "問い合わせ専用Slackに参加する （別タブで開きます）" })).toHaveAttribute("href", "https://join.slack.com/t/example/shared_invite/zt-test~abc");
  await expect(page.getByRole("link", { name: "Slackアプリで担当者へのDMを開く" })).toHaveAttribute("href", "slack://user?team=TEXAMPLE01&id=UEXAMPLE1");
  await expect(page.getByRole("link", { name: "担当者のSlackプロフィールを開く（別タブ）" })).toHaveAttribute("href", "https://example.slack.com/team/UEXAMPLE1");
  await expect(page.getByRole("main")).not.toContainText("担当テスト");
  expect(await page.content()).not.toContain("担当テスト");
  await expect(page.locator("main form")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("contact-dm.png"), fullPage: true });
  for (const path of ["/api/contact/slack", "/api/contact/slack/command", "/api/contact", "/api/contact/conversation"]) expect((await request.post(path, { data: {} })).status()).toBe(503);
  await page.goto("/contact/slack");
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole("heading", { name: "Slackでお問い合わせ" })).toBeVisible();
});
