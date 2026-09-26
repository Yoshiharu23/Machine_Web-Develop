import { expect, test } from "@playwright/test";

test("公開入口からデモへ移動し、ホームへ戻れる", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page).toHaveTitle(/Machine Economics/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("学びを、つなぐ。");
  await expect(page.getByRole("complementary", { name: "デモについて" })).toContainText("ログインや実際の資料閲覧はまだ利用できません");
  await page.getByRole("link", { name: "会員画面のデモを見る" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("学びのつづきは、ここから。");
  await expect(page.getByRole("complementary", { name: "デモについて" })).toBeVisible();
  await page.getByRole("link", { name: "ホームに戻る" }).click();
  await expect(page).toHaveURL("/");
  expect(errors).toEqual([]);
});

test("会員画面への直接アクセスでも架空データのみを表示する", async ({ page }) => {
  await page.goto("/app");
  const library = page.getByRole("region", { name: "資料ライブラリ" });
  await expect(library.getByRole("article")).toHaveCount(3);
  for (const title of ["データで学ぶファイナンス入門", "はじめてのデータ分析ノート", "アイデアをアプリにするまで"]) {
    await expect(library.getByRole("heading", { name: title })).toBeVisible();
  }
  // サンプルを実資料として開かせたり、架空の認証情報を入力させたりしない。
  await expect(library.getByRole("link")).toHaveCount(0);
  await expect(page.locator("input")).toHaveCount(0);
  const departments = page.getByRole("region", { name: "部門一覧" });
  for (const name of ["ファイナンス", "AI・データ", "アプリ開発"]) {
    await expect(departments.getByRole("heading", { name, exact: true })).toBeVisible();
  }
});

test("キーボードで本文へ移動でき、画面幅からはみ出さない", async ({ page }) => {
  for (const route of ["/", "/app"]) {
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
