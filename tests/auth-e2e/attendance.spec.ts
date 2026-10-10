import { expect, test, type Page } from "@playwright/test";
import { localClients } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";
import { localDateTime } from "../../src/features/events/validation";

test("活動登録・出席ボタン・再訪・出席者確認・中止をPCとスマートフォンで使う", async ({ page }) => {
  const { admin } = localClients();
  const title = `出席操作検証 ${Date.now()}`;
  let activityId = "";
  async function login(email: string) {
    await page.goto("/login");
    await page.getByLabel("メールアドレス").fill(email);
    await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
    await page.getByRole("button", { name: "ログイン", exact: true }).click();
    await expect(page).toHaveURL(/\/app$/);
  }
  async function logout(p: Page) { await p.getByRole("button", { name: "ログアウト", exact: true }).click(); await expect(p).toHaveURL(/\/login/); }
  try {
    await login("lead@example.test");
    await page.goto("/app/manage/events/new");
    await page.getByLabel("活動名", { exact: true }).fill(title);
    await page.getByLabel("開始日時（日本時間）").fill(localDateTime(new Date(Date.now() - 3600000).toISOString()));
    await page.getByLabel("終了日時（日本時間）").fill(localDateTime(new Date(Date.now() + 3600000).toISOString()));
    await page.getByLabel("場所", { exact: true }).fill("アドバンスラーニングルーム（検証）");
    await page.getByRole("button", { name: "活動を登録", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("活動を保存しました");
    activityId = new URL(page.url()).pathname.split("/").at(-1)!;
    await logout(page);
    await login("member@example.test");
    await page.goto("/app/events");
    const card = page.getByRole("article", { name: title, exact: true });
    await expect(card).toContainText("場所：アドバンスラーニングルーム（検証）");
    await expect(card.getByRole("button", { name: "出席する", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "参加する", exact: true })).toHaveCount(0);
    await card.getByRole("button", { name: "出席する", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("出席を記録しました");
    await expect(card).toContainText("出席済み");
    await page.reload();
    await expect(card.getByRole("button", { name: "出席する", exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto(`/app/manage/events/${activityId}`);
    await expect(page.getByRole("heading", { name: "このページを利用する権限がありません。" })).toBeVisible();
    await logout(page);
    await login("lead@example.test");
    await page.goto(`/app/manage/events/${activityId}`);
    await expect(page.getByRole("heading", { name: "出席者（1人）" })).toBeVisible();
    await expect(page.getByText("テスト一般会員", { exact: true })).toBeVisible();
    await page.getByLabel("場所", { exact: true }).fill("アクロスウィング 第2教室（変更後）");
    await page.getByLabel("この活動を中止する").check();
    await page.getByLabel("変更理由", { exact: true }).fill("活動日時・場所・開催状況の検証更新");
    await page.getByRole("button", { name: "活動を保存", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("活動を保存しました");
    await expect(page.getByRole("heading", { name: "出席者（1人）" })).toBeVisible();
    await page.goto("/app/manage/events");
    await expect(page.getByRole("article", { name: title, exact: true })).toContainText("場所：アクロスウィング 第2教室（変更後）");
    await logout(page);
    await login("multi@example.test");
    await page.goto("/app/events");
    await expect(card).toContainText("この活動は中止されました");
    await expect(card).toContainText("場所：アクロスウィング 第2教室（変更後）");
    await expect(card.getByRole("button", { name: "出席する", exact: true })).toHaveCount(0);
  } finally {
    if (activityId) await admin.from("activities").delete().eq("id", activityId);
    else await admin.from("activities").delete().eq("title", title);
  }
});

test("活動場所の未定・長い場所名の保存・消去を今後と過去の一覧で確認する", async ({ page }) => {
  const { admin } = localClients();
  const title = `活動場所検証 ${Date.now()}`;
  const location = "建物名と教室名".repeat(28) + "会議室A"; // 200文字。改行なしでもスマートフォンに収まる。
  expect(location.length).toBe(200);
  let activityId = "";
  try {
    await page.goto("/login");
    await page.getByLabel("メールアドレス").fill("lead@example.test");
    await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
    await page.getByRole("button", { name: "ログイン", exact: true }).click();
    await expect(page).toHaveURL(/\/app$/);
    await page.goto("/app/manage/events/new");
    await page.getByLabel("活動名", { exact: true }).fill(title);
    await page.getByLabel("開始日時（日本時間）").fill(localDateTime(new Date(Date.now() + 3600000).toISOString()));
    await page.getByLabel("終了日時（日本時間）").fill(localDateTime(new Date(Date.now() + 7200000).toISOString()));
    await expect(page.getByLabel("場所", { exact: true })).toHaveAttribute("maxlength", "200");
    await expect(page.getByLabel("場所", { exact: true })).toHaveAccessibleDescription(/空欄にすると「未定」/);
    await page.getByRole("button", { name: "活動を登録", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("活動を保存しました");
    activityId = new URL(page.url()).pathname.split("/").at(-1)!;
    const card = page.getByRole("article", { name: title, exact: true });
    for (const path of ["/app/events", "/app/manage/events"]) {
      await page.goto(path);
      await expect(card).toContainText("場所：未定");
    }
    await page.goto(`/app/manage/events/${activityId}`);
    await page.getByLabel("場所", { exact: true }).fill(location);
    await page.getByLabel("変更理由", { exact: true }).fill("活動日時・場所・開催状況の検証更新");
    await page.getByRole("button", { name: "活動を保存", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("活動を保存しました");
    await page.reload();
    await expect(page.getByLabel("場所", { exact: true })).toHaveValue(location);
    for (const path of ["/app/events", "/app/manage/events"]) {
      await page.goto(path);
      await expect(card).toContainText(`場所：${location}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    await page.goto(`/app/manage/events/${activityId}`);
    await page.getByLabel("場所", { exact: true }).fill("   ");
    await page.getByLabel("開始日時（日本時間）").fill(localDateTime(new Date(Date.now() - 7200000).toISOString()));
    await page.getByLabel("終了日時（日本時間）").fill(localDateTime(new Date(Date.now() - 3600000).toISOString()));
    await page.getByLabel("変更理由", { exact: true }).fill("活動日時・場所・開催状況の検証更新");
    await page.getByRole("button", { name: "活動を保存", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("活動を保存しました");
    await expect(page.getByLabel("場所", { exact: true })).toHaveValue("");
    for (const path of ["/app/events?past=1", "/app/manage/events"]) {
      await page.goto(path);
      await expect(card).toContainText("場所：未定");
    }
  } finally {
    if (activityId) await admin.from("activities").delete().eq("id", activityId);
    else await admin.from("activities").delete().eq("title", title);
  }
});
