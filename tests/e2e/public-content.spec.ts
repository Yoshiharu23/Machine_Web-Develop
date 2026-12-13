import { expect, test } from "@playwright/test";

test("公開紹介の3部門から詳細へ進み、部門間を移動できる", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toContainText("創設5年目");
  const facts = page.getByRole("region", { name: "サークルの現在" });
  await expect(facts).toContainText("45人");
  await expect(facts).toContainText("2026年10月1日時点");
  for (const [slug, name] of [["finance", "ファイナンス"], ["ai-data", "AI・データ"], ["app-development", "アプリ開発"]]) {
    await page.goto("/");
    await page.getByRole("link", { name: `${name}を知る` }).click();
    await expect(page).toHaveURL(`/departments/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("navigation", { name: "ほかの部門" }).getByRole("link")).toHaveCount(2);
    await page.getByRole("navigation", { name: "ほかの部門" }).getByRole("link").first().click();
    await expect(page).not.toHaveURL(`/departments/${slug}`);
  }
  await page.goto("/departments/unknown");
  await expect(page.getByRole("heading", { name: "ページが見つかりませんでした。" })).toBeVisible();
});

test("活動の出典・日付・外部リンクを示し、現在と過去を区別する", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "実績と大学の紹介記事を見る" }).click();
  await expect(page).toHaveURL(/\/activities#cfa$/);
  const cfa = page.locator("#cfa");
  await expect(cfa).toContainText("日本大会優勝");
  await expect(cfa.locator("time")).toHaveAttribute("datetime", "2024-01-11");
  await expect(cfa.getByRole("link")).toHaveAttribute("href", "https://www.ritsumei.ac.jp/ec/graduate/info/detail/?id=514");
  const lecture = page.locator("#data-scientist-talk");
  await expect(lecture).toContainText("2022年5月23日");
  await expect(lecture.locator("time")).toHaveAttribute("datetime", "2022-06-03");
  await expect(lecture.getByRole("link")).toHaveAttribute("href", "https://www.ritsumei.ac.jp/ec/info/detail/?id=364");
  await expect(page.locator("#community")).toContainText("立命の家");
  await expect(page.locator("#community")).toContainText("草津市キャンパスツアー");
  const festival = page.locator("#community #bkc-festival");
  await expect(festival.getByRole("heading")).toHaveText("BKC学園祭");
  await expect(festival).toContainText("子どもも楽しめる仮想投資ゲーム");
  await expect(festival).toContainText("性別を問わず幅広い世代");
  await expect(festival).toContainText("20営業日後の実際の株価");
  await expect(festival.getByRole("link", { name: /100万円投資バトル2026で遊ぶ/ })).toHaveAttribute("href", "https://quant-royale-2026.rits-itsuki0709.chatgpt.site/");
  await expect(festival.locator("time")).toHaveAttribute("datetime", "2026");
  await expect(page.locator("#past")).toContainText("過去の取り組み");
  await expect(page.locator("#ritsumei-no-ie")).toContainText("投資すごろく");
  await expect(page.locator("#ritsumei-no-ie time")).toHaveAttribute("datetime", "2025-09-18");
  await expect(page.locator("#kusatsu-tour")).toContainText("事業全体の紹介");
  await expect(page.locator("#kusatsu-tour a")).toHaveAttribute("href", "https://www.city.kusatsu.shiga.jp/kosodate/kyoiku/kyoiku/report/r7/kyoikusomu180.html");
  await expect(page.getByRole("link", { name: /@bkc_mceconomics/ })).toHaveAttribute("href", "https://www.instagram.com/bkc_mceconomics/");
  for (const link of await page.locator('a[target="_blank"]').all()) {
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toContainText("新しいタブ");
  }
  await expect(page.getByRole("main")).not.toContainText("最も信頼");
  await expect(page.getByRole("main")).not.toContainText("毎週月曜日");
});

test("FAQをキーボードで開閉でき、ナビゲーションが現在地を示す", async ({ page }) => {
  await page.goto("/");
  const question = page.locator("summary").filter({ hasText: "活動日や参加方法" });
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details[open]")).toContainText("窓口は準備中");
  await page.keyboard.press("Enter");
  await expect(page.locator("details[open]")).toHaveCount(0);
  await page.getByRole("navigation", { name: "メインナビゲーション" }).getByRole("link", { name: "サークルについて" }).click();
  await expect(page).toHaveURL("/circle");
  await expect(page.getByRole("link", { name: "サークルについて", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.locator("#vision")).toContainText("目標です");
});

test("320px・768pxでも公開ページに横スクロールが生じない", async ({ page }) => {
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/circle", "/activities", "/schedule", "/departments/finance", "/departments/ai-data", "/departments/app-development", "/contact"]) {
      await page.goto(route);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${route} at ${width}px`).toBe(true);
    }
  }
});

test("公開の活動予定へ移動し、DB未設定時も案内を表示する", async ({ page }) => {
  await page.goto("/activities");
  await page.getByRole("link", { name: "公開の活動予定", exact: true }).click();
  await expect(page).toHaveURL("/schedule");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("公開の活動予定");
  await expect(page.getByRole("region", { name: "公開活動一覧" })).toContainText("日時はすべて日本時間です");
  await page.getByRole("link", { name: "過去の活動", exact: true }).click();
  await expect(page).toHaveURL("/schedule?past=1");
  await expect(page.getByRole("link", { name: "過去の活動", exact: true })).toHaveAttribute("aria-current", "page");
});

test("現在の活動日時・場所・テーマが正しい部門に表示される", async ({ page }) => {
  for (const route of ["/", "/activities"]) {
    await page.goto(route);
    const current = page.locator("#current-activities");
    await expect(current).toContainText("アクロスウィング アドバンスラーニングルーム");
    await expect(current.getByRole("article", { name: "AI・データ部門" })).toContainText("月曜5限・6限");
    await expect(current.getByRole("article", { name: "AI・データ部門" })).toContainText("機械学習の数理");
    await expect(current.getByRole("article", { name: "ファイナンス部門" })).toContainText("木曜5限・6限");
    await expect(current.getByRole("article", { name: "ファイナンス部門" })).toContainText("企業価値評価");
  }
  for (const [slug, topic] of [["finance", "企業価値評価"], ["ai-data", "機械学習の数理"]]) {
    await page.goto(`/departments/${slug}`);
    await expect(page.locator("#current-activities article")).toHaveCount(1);
    await expect(page.locator("#current-activities")).toContainText(topic);
  }
  await page.goto("/departments/app-development");
  await expect(page.locator("#current-activities")).toHaveCount(0);
});
