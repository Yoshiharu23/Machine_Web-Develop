import { expect, test } from "@playwright/test";

test("動きを減らす設定で、写真と本文を演出なしで閲覧できる", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("経済を読む。モデルを理解する。自分でつくる。");
  await expect(page.locator("[data-hero-first]")).toHaveCSS("position", "relative");
  await expect(page.locator("#challenge-title")).toHaveText("その熱量が、次の挑戦を動かす。");
  const photo = page.getByRole("img", { name: "学び合う4人のサークルメンバー" });
  await photo.scrollIntoViewIfNeeded();
  await expect(photo).toBeVisible();
  const poster = page.locator('section[aria-labelledby="learning-title"]');
  const cards = poster.locator("p:has(span)");
  await expect(cards).toHaveCount(3);
  const background = poster.locator("[aria-hidden=true]:has(+ img)");
  const photoBottom = await photo.evaluate(element => element.getBoundingClientRect().bottom);
  const backgroundBottom = await background.evaluate(element => element.getBoundingClientRect().bottom);
  const cardsTop = await cards.evaluateAll(items => Math.min(...items.map(item => item.getBoundingClientRect().top)));
  expect(cardsTop - Math.max(photoBottom, backgroundBottom)).toBeGreaterThanOrEqual(12);
  await expect.poll(() => photo.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("link", { name: "3つの部門", exact: true }).click();
  await expect(page).toHaveURL(/#departments$/);
  await expect(page.locator("#departments-title")).toBeInViewport();
  expect(await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running").length)).toBe(0);
  await expect(page.getByRole("link", { name: "ファイナンスを知る" })).toBeVisible();
});

test("JavaScriptを無効にしても公開の本文と部門リンクが使える", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("#learning-title")).toBeVisible();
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
  await page.evaluate(() => document.fonts.ready);
  const first = page.locator("[data-hero-first]");
  const second = page.locator("[data-hero-second]");
  await expect(first.locator("h1")).toHaveText("経済を読む。モデルを理解する。自分でつくる。");
  await expect(second.locator("h2")).toHaveText("その熱量が、次の挑戦を動かす。");
  await expect.poll(() => first.locator("img").evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(second).toContainText("02 / 02");
  await expect(page.locator("[data-hero-third]")).toHaveCount(0);
  await expect(first.locator("h1")).toHaveCSS("color", "rgb(141, 40, 95)");
  await expect(first).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(first).toHaveCSS("position", "sticky");
  // A short scene pins only once its own top reaches the viewport top.
  const start = await first.evaluate(element => {
    const rect = element.getBoundingClientRect();
    return window.scrollY + rect.top + Math.max(0, rect.height - window.innerHeight) + 120;
  });
  await page.evaluate(y => window.scrollTo(0, y), start);
  const pinned = (await first.boundingBox())!.y;
  const before = (await second.boundingBox())!.y;
  await page.evaluate(y => window.scrollTo(0, y + 180), start);
  await expect.poll(async () => (await second.boundingBox())!.y).toBeLessThan(before - 150);
  expect(Math.abs((await first.boundingBox())!.y - pinned)).toBeLessThan(3);
  await expect.poll(() => second.locator("img").evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await second.locator("h2").scrollIntoViewIfNeeded();
  await expect(second.locator("h2")).toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(first.locator("h1")).toBeInViewport();
  await expect(second).not.toBeInViewport();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(first).toHaveCSS("position", "relative");
  await expect(second).toHaveCSS("position", "relative");
  await page.emulateMedia({ reducedMotion: "no-preference" });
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
  await aligned("CFA協会リサーチ・チャレンジ 日本大会優勝");
  await expect(previous).toBeDisabled();
  for (const title of ["マーケティング分析コンテスト", "CFA協会リサーチ・チャレンジ 2026", "日経STOCKリーグ", "講演会「データサイエンティストという職業」"]) {
    await next.click();
    await aligned(title);
  }
  await expect(next).toBeDisabled();
  await expect(rail.getByRole("heading", { name: "CFA協会リサーチ・チャレンジ 日本大会優勝", exact: true })).not.toBeInViewport();
  await rail.focus();
  await page.keyboard.press("Home");
  await aligned("CFA協会リサーチ・チャレンジ 日本大会優勝");
  await page.keyboard.press("ArrowRight");
  await aligned("マーケティング分析コンテスト");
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


test("地域活動の写真は重ならず、スクロールで上へ動き、逆方向にも追従する", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const route of ["/", "/activities"]) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    const ids = ["ritsumei-no-ie", "kusatsu-tour", "bkc-festival"];
    expect(await page.locator("[data-community-scene]").evaluateAll(scenes => scenes.map(s => s.id))).toEqual(ids);
    for (const id of ids) {
      const scene = page.locator(`#${id}`);
      const photos = scene.locator("[data-community-photo]");
      await expect(photos).toHaveCount(3);
      const mobile = await page.evaluate(() => matchMedia("(max-width: 760px)").matches);
      if (mobile) {
        const overlay = await scene.locator("h3").evaluate(title =>
          getComputedStyle(title.parentElement!, "::before").content);
        expect(overlay).toBe("none");
      }
      const start = await scene.evaluate(e => window.scrollY + e.getBoundingClientRect().top);
      const offset = () => photos.first().evaluate(e => e.getBoundingClientRect().top - e.closest("article")!.getBoundingClientRect().top);
      await page.evaluate(y => window.scrollTo(0, y), start);
      await expect.poll(() => scene.evaluate(e => e.style.getPropertyValue("--photo-shift"))).not.toBe("");
      // The motion preference change can set --photo-shift before the scroll frame runs.
      await page.evaluate(() => new Promise<void>(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await expect.poll(() => photos.locator("img").evaluateAll(images =>
        images.filter(image => (image as HTMLImageElement).naturalWidth > 0).length)).toBe(3);
      const before = await offset();
      await page.evaluate(y => window.scrollTo(0, y + 240), start);
      await expect.poll(offset).toBeLessThan(before - 15);
      await page.evaluate(y => window.scrollTo(0, y), start);
      await expect.poll(async () => Math.abs(await offset() - before)).toBeLessThan(3);
      const height = await scene.evaluate(e => e.getBoundingClientRect().height);
      for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
        await page.evaluate(y => window.scrollTo(0, y), start + progress * height);
        await expect.poll(() => scene.evaluate((article, mobile) => {
          const elements = Array.from(article.querySelectorAll("[data-community-photo]"));
          if (mobile) {
            const copy = article.querySelector("h3")!.parentElement!;
            elements.push(copy, article.lastElementChild!);
          }
          const boxes = elements.map(e => e.getBoundingClientRect());
          return boxes.every((a, i) => boxes.slice(i + 1).every(b => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top));
        }, mobile)).toBe(true);
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const photo of await photos.all()) await expect(photo).toHaveCSS("transform", "none");
      await page.emulateMedia({ reducedMotion: "no-preference" });
    }
  }
});


test("PCの冒頭と各紹介が1画面の高さに収まる", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "PC専用のレイアウト検証");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    for (const selector of ["[data-hero-first]", "#challenge"]) {
      expect((await page.locator(selector).boundingBox())!.height, selector).toBeLessThanOrEqual(viewport.height + 1);
    }
    const rail = page.getByRole("region", { name: "コンテストへの挑戦" });
    const photos = rail.locator("article figure img");
    await expect(photos).toHaveCount(3);
    for (const photo of await photos.all()) {
      const gap = await photo.evaluate(image => {
        const article = image.closest("article")!;
        const card = article.getBoundingClientRect();
        const rect = image.getBoundingClientRect();
        return Math.max(Math.abs(rect.top - card.top - article.clientTop),
          Math.abs(card.bottom - rect.bottom - article.clientTop));
      });
      expect(gap, `${viewport.width}pxでの写真上下の余白`).toBeLessThan(1);
      await expect(photo).toHaveCSS("object-fit", "contain");
    }
    const units = page.locator('#current-activities article, #departments article, [data-community-scene]');
    for (const unit of await units.all()) expect((await unit.boundingBox())!.height).toBeLessThanOrEqual(viewport.height - 110);
    expect(await page.locator('#about-title').evaluate(e => e.closest('section')!.getBoundingClientRect().height)).toBeLessThanOrEqual(viewport.height - 110);
    await page.goto('/activities#ritsumei-no-ie');
    for (const unit of await page.locator('[data-community-scene]').all()) expect((await unit.boundingBox())!.height).toBeLessThanOrEqual(viewport.height - 110);
    await expect.poll(async () => ((await page.locator('#ritsumei-no-ie').boundingBox())!.y + (await page.locator('#ritsumei-no-ie').boundingBox())!.height)).toBeLessThanOrEqual(viewport.height);
  }
});
