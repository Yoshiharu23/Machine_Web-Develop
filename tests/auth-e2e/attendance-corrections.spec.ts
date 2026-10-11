import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { localClients } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";
import { localDateTime } from "../../src/features/events/validation";
test("本人の出席取消・再出席と終了後の運用訂正・履歴を利用する", async ({ page }) => {
  const { admin } = localClients(), id = randomUUID(), title = `出席訂正UI ${Date.now()}`;
  const lead = (await admin.auth.admin.listUsers()).data.users.find((u) => u.email === "lead@example.test")!;
  const start = Date.now() - 3600000;
  expect((await admin.from("activities").insert({ id, title, description: "架空の活動", location: "検証室", department_id: "finance", starts_at: new Date(start).toISOString(), ends_at: new Date(Date.now() + 3600000).toISOString(), cancelled: false, created_by: lead.id })).error).toBeNull();
  async function login(email: string) {
    await page.goto("/login"); await page.getByLabel("メールアドレス").fill(email);
    await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
    await page.getByRole("button", { name: "ログイン", exact: true }).click(); await expect(page).toHaveURL(/\/app$/);
  }
  try {
    await login("member@example.test"); await page.goto("/app/events");
    const card = page.getByRole("article", { name: title, exact: true });
    await card.getByRole("button", { name: "出席する", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("出席を記録しました");
    await card.getByRole("checkbox", { name: "誤って記録した出席を取り消します" }).check();
    await card.getByRole("button", { name: "出席を取り消す", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("出席を取り消しました");
    await expect(card).not.toContainText("出席済み");
    await card.getByRole("button", { name: "出席する", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("出席を記録しました");
    await admin.from("activities").update({ ends_at: new Date(Date.now() - 60000).toISOString() }).eq("id", id);
    await page.goto("/app/events?past=1");
    await expect(card).toContainText("終了後の訂正は運用担当者へ依頼");
    await expect(card.getByRole("button", { name: "出席を取り消す", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "ログアウト", exact: true }).click();
    await expect(page).toHaveURL(/\/login/);
    await login("lead@example.test"); await page.goto(`/app/manage/events/${id}`);
    const candidate = page.getByRole("article", { name: "出席訂正：テスト一般会員", exact: true });
    if (!await candidate.getByRole("combobox", { name: "訂正後の状態", exact: true }).isVisible()) await candidate.locator("summary").click();
    await candidate.getByRole("combobox", { name: "訂正後の状態", exact: true }).selectOption("absent");
    await candidate.getByRole("textbox", { name: "訂正理由", exact: true }).fill("本人からの誤操作申告を確認");
    await candidate.getByRole("button", { name: "出席を訂正する", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("出席を訂正しました");
    await expect(candidate).toContainText("出席記録なし");
    await expect(page.getByText("理由：本人からの誤操作申告を確認", { exact: true })).toBeVisible();
    // 取り消した記録へ出席を追加し、理由と正しい時刻を保存する。
    if (!await candidate.getByRole("combobox", { name: "訂正後の状態", exact: true }).isVisible()) await candidate.locator("summary").click();
    await candidate.getByRole("combobox", { name: "訂正後の状態", exact: true }).selectOption("present");
    await candidate.getByRole("textbox", { name: "出席時刻（日本時間）", exact: true }).fill(localDateTime(new Date(start + 600000).toISOString()));
    await candidate.getByRole("textbox", { name: "訂正理由", exact: true }).fill("運用確認による出席追加");
    await candidate.getByRole("button", { name: "出席を訂正する", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("出席を訂正しました");
    await expect(candidate).toContainText("出席済み");
    await expect(page.getByText("理由：運用確認による出席追加", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: "ログアウト", exact: true }).click(); await expect(page).toHaveURL(/\/login/);
    await login("member@example.test"); await page.goto("/app/events?past=1"); await expect(card).toContainText("出席済み");
  } finally { await admin.from("activities").delete().eq("id", id); }
});
