import { expect, test } from "@playwright/test";

test("本番の公開ページとSlack DM窓口を表示し、会員・認証の非公開性を維持する", async ({ page, context, request }) => {
  const home = await page.goto("/");
  expect(home?.status()).toBe(200);
  expect(home?.headers()["x-robots-tag"]).toBeUndefined();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
  await page.goto("/contact");
  await expect(page.getByRole("link", { name: "Slackで問い合わせる" })).toHaveAttribute("href", "https://example.slack.com/team/UEXAMPLE1");
  await expect(page.locator("body")).not.toContainText("本番検証非公開担当者");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  const login = await request.get("/login");
  expect(login.headers()["x-robots-tag"]).toContain("noindex");
  expect(login.headers()["cache-control"]).toContain("no-store");
  expect((await request.get("/api/me")).status()).toBe(401);
  expect((await request.patch("/api/me", { headers: { origin: "https://evil.test" }, data: { display_name: "拒否" } })).status()).toBe(403);
  // 確認画面のGETだけでは架空トークンを交換せず、認証Cookieも作成しない。
  await page.goto("/auth/callback?type=invite&token_hash=production-smoke-test-token-only");
  await expect(page.getByRole("button", { name: "確認して続ける" })).toBeVisible();
  expect((await context.cookies()).filter(cookie => cookie.name.startsWith("sb-"))).toHaveLength(0);
});

test("本番ではローカルOriginから再設定メールを送信しない", async ({ page }) => {
  await page.goto("/auth/recover");
  await page.getByLabel("メールアドレス").fill("no-send@example.test");
  await page.getByRole("button", { name: /送信/ }).click();
  await expect(page).toHaveURL(/message=send/);
});

// 実DB・会員データ・メールを使わず、本番Originが認証段階まで進むことを確認する。
test("正しい本番URLの保存要求はOrigin検証を通り、旧URLとHost不一致は拒否する", async ({ request }) => {
  const origin = "https://ritsmceconomics.com";
  for (const path of ["/api/me", "/api/me/profile"]) {
    const allowed = await request.patch(path, { headers: { origin, host: "ritsmceconomics.com" }, data: {} });
    expect(allowed.status()).toBe(401); // Cookieなしなので認証で停止する。Origin拒否の403ではない。
    for (const headers of [
      { origin: "https://mceconomics.com", host: "ritsmceconomics.com" },
      { origin: "https://ritseconomics.com", host: "ritsmceconomics.com" },
      { origin, host: "evil.test" },
    ]) {
      const rejected = await request.patch(path, { headers, data: {} });
      expect(rejected.status()).toBe(403);
      expect((await rejected.json()).code).toBe("INVALID_ORIGIN");
    }
  }
});
