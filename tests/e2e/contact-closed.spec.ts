import { expect, test } from "@playwright/test";
test("問い合わせ受付は公開前に閉じ、確認画面も本番では公開しない", async ({ page, request }) => {
  await page.goto("/contact");
  await expect(page.getByRole("main")).toContainText("窓口準備中");
  const response = await request.post("/api/contact", { data: { email: "example@example.test", body: "架空データ", verified_identity: "forged" } });
  expect(response.status()).toBe(503);
  expect(await response.json()).toHaveProperty("code", "contact_not_ready");
  const preview = await page.goto("/contact/preview");
  expect(preview?.status()).toBe(404);
  expect((await page.goto("/contact/local"))?.status()).toBe(404);
  expect((await page.goto("/contact/conversation"))?.status()).toBe(404);
  expect((await request.post("/api/contact/conversation", { data: { action: "list" } })).status()).toBe(503);
  const local = await request.post("/api/contact/local", { data: { action: "list" } });
  expect(local.status()).toBe(503);
  expect((await page.goto("/contact/staff"))?.status()).toBe(404);
  expect((await request.post("/api/contact/staff", { data: { action: "list" } })).status()).toBe(503);
});
