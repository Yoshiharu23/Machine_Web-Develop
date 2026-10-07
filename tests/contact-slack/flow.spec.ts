import { test, expect } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
import { localClients } from "../../scripts/lib/local-supabase.ts";
const { admin } = localClients();
test("メールなしの受付から署名付きSlackコマンドまで（外部通信なし）", async ({ page, request }, info) => {
  let nonce = ""; const submissions: string[] = [];
  await page.route("**/api/contact/slack", async route => {
    nonce = route.request().postDataJSON().request_id; submissions.push(nonce);
    const response = await route.fetch();
    if (submissions.length === 1) await route.abort("failed"); else await route.fulfill({ response });
  });
  try {
    await page.goto("/contact");
    await expect(page.getByRole("heading", { name: "お問い合わせ", exact: true })).toBeVisible();
    await expect(page.locator('input[type="email"], select')).toHaveCount(0);
    await page.getByLabel("呼び名（任意）").fill("動作確認");
    await page.getByLabel("相談内容", { exact: true }).fill("入会前の架空の相談です。");
    await page.getByRole("checkbox").check();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`contact-slack-${info.project.name}.png`), fullPage: true });
    await page.getByRole("button", { name: "送信してSlackへ進む" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page.getByLabel("相談内容", { exact: true })).toHaveValue("入会前の架空の相談です。");
    await page.getByRole("button", { name: "送信してSlackへ進む" }).click();
    await expect(page.getByRole("heading", { name: "Slackで相談を始めましょう" })).toBeVisible();
    expect(submissions).toHaveLength(2); expect(submissions[0]).toBe(submissions[1]);
    const code = (await page.getByLabel("Slackに入力する文字列").inputValue()).split(" ")[1];
    const rows = await admin.from("slack_contact_requests").select("id,state").eq("request_id", nonce);
    expect(rows.data).toHaveLength(1); expect(rows.data![0].state).toBe("waiting");
    const user = "U" + randomUUID().replaceAll("-", "").toUpperCase();
    const raw = new URLSearchParams({ command: "/soudan", text: code, team_id: "TTEST00001", api_app_id: "ATEST00001", user_id: user }).toString();
    const ts = String(Math.floor(Date.now() / 1000));
    const headers = { "content-type": "application/x-www-form-urlencoded", "x-slack-request-timestamp": ts, "x-slack-signature": `v0=${createHmac("sha256", "a".repeat(32)).update(`v0:${ts}:${raw}`).digest("hex")}` };
    expect((await request.post("/api/contact/slack/command", { headers, data: raw + "x" })).status()).toBe(401);
    const claim = await request.post("/api/contact/slack/command", { headers, data: raw });
    expect(claim.status()).toBe(200); expect((await claim.json()).response_type).toBe("ephemeral");
    const state = await admin.from("slack_contact_requests").select("state,slack_user_id").eq("request_id", nonce).single();
    expect(state.data).toEqual({ state: "queued", slack_user_id: user });
    expect((await request.post("/api/contact/slack", { headers: { Origin: "https://other.example" }, data: {} })).status()).toBe(403);
  } finally { if (nonce) await admin.from("slack_contact_requests").delete().eq("request_id", nonce); }
});
