import { expect, test } from "@playwright/test";

test("動きを減らす設定で、写真と本文を演出なしで閲覧できる", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("経済を読む。モデルを理解する。自分でつくる。");
  await expect(page.locator("[data-hero-first]")).toHaveCSS("position", "relative");
  await expect(page.locator("#challenge-title")).toHaveText("その熱量が、次の挑戦を動かす。");
  const photo = page.getByRole("img", { name: "学び合う4人のサークルメンバー" });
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
    await expect(page.locator("#challenge-title")).toBeVisible();
    await expect(page.locator("[data-hero-first]")).toHaveCSS("position", "relative");
    await page.getByRole("link", { name: "私たちの活動へ" }).click();
    await expect(page).toHaveURL(/#current-activities$/);
    const contestLink = page.getByRole("link", { name: "日経STOCKリーグの活動を見る" });
    await contestLink.focus();
    await expect(contestLink).toBeInViewport();
    await page.getByRole("link", { name: "ファイナンスを知る" }).click();
    await expect(page).toHaveURL(/\/departments\/finance$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ファイナンス");
  } finally { await context.close(); }
});


test("冒頭の2画面をスクロールで往復し、その後の活動へ進める", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const first = page.locator("[data-hero-first]");
  const second = page.locator("[data-hero-second]");
  await expect(first).toHaveCSS("position", "sticky");
  // At two points during the transition the first scene stays in place while the second advances.
  // Begin after the first scene reaches its sticky position, even when it is shorter than the viewport.
  const start = await first.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return window.scrollY + rect.top + Math.max(0, rect.height - window.innerHeight) + 120;
  });
  await page.evaluate(y => window.scrollTo(0, y), start);
  const firstTop = (await first.boundingBox())!.y;
  const secondTop = (await second.boundingBox())!.y;
  await page.evaluate(y => window.scrollTo(0, y + 180), start);
  await expect.poll(async () => (await second.boundingBox())!.y).toBeLessThan(secondTop - 150);
  expect(Math.abs((await first.boundingBox())!.y - firstTop)).toBeLessThan(3);
  await page.locator("#challenge-title").scrollIntoViewIfNeeded();
  const portrait = page.getByRole("img", { name: "マイクを手に、自分の考えを伝えるサークルのメンバー" });
  await portrait.scrollIntoViewIfNeeded();
  await expect.poll(() => portrait.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(first).toHaveCSS("position", "relative");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator("#hero-title")).toBeInViewport();
  await page.getByRole("link", { name: "私たちの活動へ" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#current-activities$/);
  await expect(page.locator("#current-title")).toBeInViewport();
});

test("コンテストと講演会の5枚をボタン・横スクロール・キーボードで閲覧できる", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const rail = page.getByRole("region", { name: "コンテストへの挑戦" });
  const next = page.getByRole("button", { name: "次の活動", exact: true });
  const previous = page.getByRole("button", { name: "前の活動", exact: true });
  await rail.scrollIntoViewIfNeeded();
  const aligned = async (title: string) => {
    const heading = rail.getByRole("heading", { name: title, exact: true });
    await expect.poll(async () => {
      const article = await heading.evaluate(element => element.closest("article")!.getBoundingClientRect().left);
      return Math.abs(article - (await rail.boundingBox())!.x);
    }).toBeLessThan(3);
  };
  await aligned("マーケティング分析コンテスト");
  await expect(previous).toBeDisabled();
  for (const title of ["CFA協会リサーチ・チャレンジ 日本大会優勝", "CFA協会リサーチ・チャレンジ 2026", "日経STOCKリーグ", "講演会「データサイエンティストという職業」"]) {
    await next.click();
    await aligned(title);
  }
  await expect(next).toBeDisabled();
  await expect(rail.getByRole("heading", { name: "CFA協会リサーチ・チャレンジ 日本大会優勝", exact: true })).not.toBeInViewport();
  await rail.focus();
  await page.keyboard.press("Home");
  await aligned("マーケティング分析コンテスト");
  await page.keyboard.press("ArrowRight");
  await aligned("CFA協会リサーチ・チャレンジ 日本大会優勝");
  const beforeWheel = await rail.evaluate(element => element.scrollLeft);
  await rail.hover();
  await page.mouse.wheel(900, 0);
  await expect.poll(() => rail.evaluate(element => element.scrollLeft)).toBeGreaterThan(beforeWheel + 100);
  await rail.getByRole("link", { name: "2026年のCFAの活動を見る" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/activities#cfa-2026$/);
  await expect(page.locator("#cfa-2026-title")).toHaveText("CFA協会リサーチ・チャレンジ 2026");
  await expect.poll(() => page.locator("#cfa-2026 img").evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});
