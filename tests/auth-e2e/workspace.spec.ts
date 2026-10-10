import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { localClients } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";

const { admin } = localClients();
async function login(page: Page, email = "member@example.test") {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("学びのつづき");
}
async function id(email: string) {
  return (await admin.auth.admin.listUsers({ perPage: 1000 })).data.users.find((user) => user.email === email)!.id;
}
function container(action: "pause" | "unpause" | "stop" | "start") {
  execFileSync("docker", [action, ...(action === "stop" ? ["--timeout", "1"] : []), "supabase_rest_machine-web-develop"], { stdio: "pipe" });
}

test("共通導線、所属部門、資料・イベントの空状態と権限不足", async ({ page }) => {
  await login(page);
  const navigation = page.getByRole("navigation", { name: "会員画面のナビゲーション" });
  await expect(navigation.getByRole("link", { name: "会員ホーム", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "運用管理", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "ファイナンスのページへ" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ファイナンス");
  await expect(navigation.getByRole("link", { name: "ファイナンス", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("navigation", { name: "パンくずリスト" })).toBeVisible();
  await navigation.getByRole("link", { name: "資料ライブラリ", exact: true }).click();
  await expect(page.getByRole("form", { name: "取得済みDrive資料の検索" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Google Driveに接続" })).toBeVisible();
  await expect(page.getByRole("link", { name: /登録|アップロード/ })).toHaveCount(0);
  await navigation.getByRole("link", { name: "活動・出席", exact: true }).click();
  await expect(page.getByRole("heading", { name: "掲載されている活動はありません" })).toBeVisible();
  for (const route of ["/app/departments/ai-data", "/app/manage"]) {
    await page.goto(route);
    await expect(page.getByRole("heading", { name: "このページを利用する権限がありません。" })).toBeVisible();
    await page.getByRole("link", { name: "会員ホームに戻る", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("学びのつづき");
  }
});

test("複数所属・運用担当・責任者に合わせて部門と管理の導線を表示する", async ({ page }) => {
  for (const [email, department, management] of [
    ["multi@example.test", "AI・データ", false],
    ["operator@example.test", "アプリ開発", true],
    ["lead@example.test", "ファイナンス", true],
  ] as const) {
    await login(page, email);
    const nav = page.getByRole("navigation", { name: "会員画面のナビゲーション" });
    await nav.getByRole("link", { name: department, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(department);
    await expect(nav.getByRole("link", { name: "運用管理", exact: true })).toHaveCount(management ? 1 : 0);
    if (management) {
      await nav.getByRole("link", { name: "運用管理", exact: true }).click();
      await expect(page.getByRole("heading", { name: "あなたの運用権限" })).toBeVisible();
      await expect(page.getByRole("link", { name: "資料管理へ", exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: /会員管理|予定管理/ })).toHaveCount(0);
    }
    if (email === "lead@example.test") {
      await page.goto("/app/departments/app-development");
      await expect(page.getByRole("heading", { name: "このページを利用する権限がありません。" })).toBeVisible();
    }
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page.getByRole("status")).toContainText("ログアウトしました");
  }
});

test("既存セッションの役割回収を次の画面遷移で反映し、所属未設定も案内する", async ({ page }) => {
  const operator = await id("operator@example.test");
  const member = await id("member@example.test");
  try {
    await login(page, "operator@example.test");
    await admin.from("member_operation_roles").delete().eq("member_id", operator);
    await page.getByRole("navigation", { name: "会員画面のナビゲーション" }).getByRole("link", { name: "活動・出席", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("活動・出席");
    await expect(page.getByRole("link", { name: "運用管理", exact: true })).toHaveCount(0);
    await page.goto("/app/manage");
    await expect(page.getByRole("heading", { name: "このページを利用する権限がありません。" })).toBeVisible();
    await admin.from("department_memberships").delete().eq("member_id", member);
    await login(page);
    await expect(page.getByRole("heading", { name: "所属部門はまだ設定されていません" })).toBeVisible();
    await expect(page.getByRole("link", { name: /のページへ/ })).toHaveCount(0);
  } finally {
    await admin.from("member_operation_roles").upsert({ member_id: operator, role: "operator" });
    await admin.from("department_memberships").upsert({ member_id: member, department_id: "finance" });
  }
});

test("読み込み中、DB障害、再試行による復旧を表示する", async ({ page }) => {
  await login(page);
  try {
    container("pause");
    await page.goto("/app/materials", { waitUntil: "commit" });
    await expect(page.getByRole("status")).toContainText("読み込み中");
  } finally { container("unpause"); }
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("資料ライブラリ");
  try {
    container("stop");
    await page.goto("/app/events", { waitUntil: "commit" });
    await expect(page.getByRole("heading", { name: "会員ページを読み込めませんでした。" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("main").getByRole("alert")).toContainText("一時的にサービスを利用できません");
    await expect(page.getByRole("link", { name: "公開ホームに戻る" })).toBeVisible();
  } finally { container("start"); }
  await expect.poll(async () => !(await admin.from("departments").select("id")).error).toBe(true);
  await page.getByRole("button", { name: "再試行する" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("活動・出席");
});

test("404から戻れ、狭い画面とキーボードでも共通ナビゲーションを操作できる", async ({ page }) => {
  await login(page);
  for (const route of ["/app/departments/unknown", "/app/unknown"]) {
    await page.goto(route);
    await expect(page.getByRole("heading", { name: "ページが見つかりませんでした。" })).toBeVisible();
    await page.getByRole("link", { name: "会員ホームに戻る" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("学びのつづき");
  }
  for (const route of ["/app", "/app/departments/finance", "/app/materials", "/app/events"]) {
    await page.goto(route);
    await expect(page.getByRole("navigation", { name: "会員画面のナビゲーション" })).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "本文へ移動" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto("/app");
  const link = page.getByRole("navigation", { name: "会員画面のナビゲーション" }).getByRole("link", { name: "資料ライブラリ", exact: true });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("資料ライブラリ");
});
