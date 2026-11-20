import { expect, test, type Page } from "@playwright/test";
import { localClients } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";
import { emptyProfile } from "../../src/features/profile/validation";

const { admin } = localClients();
async function login(page: Page, email = "member@example.test") {
  await page.goto("/login"); await page.getByLabel("メールアドレス").fill(email); await page.getByLabel("パスワード", { exact: true }).fill(readFixturePassword());
  await page.getByRole("button", { name: "ログイン", exact: true }).click(); await expect(page).toHaveURL(/\/app$/);
}

test("基本情報を保存・再ログイン・消去し、所属部門は複数所属と未設定を正しく表示する", async ({ page }) => {
  await login(page);
  const { member } = await (await page.request.get("/api/me")).json();
  const original = await admin.from("member_profiles").select("*").eq("member_id", member.id).maybeSingle();
  try {
    await page.goto("/app/me");
    const form = page.getByRole("form", { name: "基本情報の設定" });
    await form.getByRole("textbox", { name: "所属大学", exact: true }).fill("  検証大学  ");
    await form.getByRole("textbox", { name: "学部・研究科", exact: true }).fill("経済学部");
    await form.getByRole("textbox", { name: "学科・専攻", exact: true }).fill("経済学科");
    await form.getByRole("combobox", { name: "学年", exact: true }).selectOption("b2");
    // 保存後のRSC再取得を待ち、フォームの作り直しで成功表示が消えないことも確認する。
    {
      const refreshed = page.waitForResponse(response => new URL(response.url()).pathname === "/app/me" && response.request().headers()["rsc"] === "1");
      await form.getByRole("button", { name: "基本情報を保存" }).click();
      await (await refreshed).finished();
    }
    await expect(form.getByRole("status")).toHaveText("基本情報を保存しました。");
    await expect(form.getByRole("textbox", { name: "所属大学", exact: true })).toHaveValue("検証大学");
    const departments = page.getByRole("region", { name: "所属部門", exact: true });
    await expect(departments).toContainText("ファイナンス");
    await expect(departments.getByRole("combobox")).toHaveCount(0);
    await page.reload();
    await expect(form.getByRole("combobox", { name: "学年", exact: true })).toHaveValue("b2");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("button", { name: "ログアウト" }).click(); await login(page);
    await page.goto("/app/me"); await expect(form.getByRole("textbox", { name: "学科・専攻", exact: true })).toHaveValue("経済学科");
    for (const label of ["所属大学", "学部・研究科", "学科・専攻"]) await form.getByRole("textbox", { name: label, exact: true }).fill("");
    await form.getByRole("combobox", { name: "学年", exact: true }).selectOption("");
    // 保存後のRSC再取得を待ち、フォームの作り直しで成功表示が消えないことも確認する。
    {
      const refreshed = page.waitForResponse(response => new URL(response.url()).pathname === "/app/me" && response.request().headers()["rsc"] === "1");
      await form.getByRole("button", { name: "基本情報を保存" }).click();
      await (await refreshed).finished();
    }
    await expect(form.getByRole("status")).toHaveText("基本情報を保存しました。");
    await page.reload(); await expect(form.getByRole("textbox", { name: "所属大学", exact: true })).toHaveValue("");
    await page.getByRole("button", { name: "ログアウト" }).click(); await login(page, "multi@example.test");
    await page.goto("/app/me"); await expect(departments.getByRole("listitem")).toHaveCount(2);
    await page.getByRole("button", { name: "ログアウト" }).click(); await login(page, "lead@example.test");
    const lead = (await (await page.request.get("/api/me")).json()).member.id;
    try {
      await admin.from("department_memberships").delete().eq("member_id", lead);
      await page.goto("/app/me"); await expect(departments).toContainText("所属部門はまだ登録されていません");
    } finally { await admin.from("department_memberships").upsert({ member_id: lead, department_id: "finance" }); }
  } finally {
    if (original.data) await admin.from("member_profiles").upsert(original.data); else await admin.from("member_profiles").delete().eq("member_id", member.id);
  }
});

test("基本情報のAPIは改ざん・不正Origin・未認証・資格回収を拒否し、通信失敗でも入力を保持する", async ({ page }) => {
  await login(page); const { member } = await (await page.request.get("/api/me")).json();
  const original = await admin.from("member_profiles").select("*").eq("member_id", member.id).maybeSingle();
  const api = "/api/me/profile", origin = "http://127.0.0.1:3100";
  try {
    for (const data of [{ ...emptyProfile, member_id: member.id }, { ...emptyProfile, departments: ["ai-data"] }, { ...emptyProfile, university: "大".repeat(101) }, { ...emptyProfile, study_year: "invalid" }]) expect((await page.request.patch(api, { headers: { origin }, data })).status()).toBe(400);
    expect((await page.request.patch(api, { headers: { origin: "https://example.invalid" }, data: emptyProfile })).status()).toBe(403);
    await admin.from("members").update({ status: "suspended" }).eq("id", member.id);
    expect((await page.request.patch(api, { headers: { origin }, data: emptyProfile })).status()).toBe(403);
    await admin.from("members").update({ status: "active" }).eq("id", member.id);
    await page.goto("/app/me"); const form = page.getByRole("form", { name: "基本情報の設定" });
    await page.route("**/api/me/profile", (route) => route.fulfill({ status: 503, json: {} }));
    await form.getByRole("textbox", { name: "所属大学", exact: true }).fill("再試行大学"); await form.getByRole("button", { name: "基本情報を保存" }).click();
    await expect(form.getByRole("alert")).toContainText("入力はそのまま"); await expect(form.getByRole("textbox", { name: "所属大学", exact: true })).toHaveValue("再試行大学");
    await page.unroute("**/api/me/profile");
    await form.getByRole("button", { name: "基本情報を保存" }).click(); await expect(form.getByRole("status")).toContainText("保存しました");
    // 保存後のRSC再取得を終えてからセッション失効を再現する。
    await page.reload(); await expect(form.getByRole("textbox", { name: "所属大学", exact: true })).toHaveValue("再試行大学");
    await page.context().clearCookies(); expect((await page.request.patch(api, { headers: { origin }, data: emptyProfile })).status()).toBe(401);
    await form.getByRole("button", { name: "基本情報を保存" }).click(); await expect(form.getByRole("alert")).toContainText("ログインの有効期限"); await expect(form.getByRole("textbox", { name: "所属大学", exact: true })).toHaveValue("再試行大学");
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", member.id);
    if (original.data) await admin.from("member_profiles").upsert(original.data); else await admin.from("member_profiles").delete().eq("member_id", member.id);
  }
});
