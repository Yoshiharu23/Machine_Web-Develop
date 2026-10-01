import { expect, test, type Page, type BrowserContext } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { writeFileSync, unlinkSync } from "node:fs";
import { localClients, readLocalStatus } from "../../scripts/lib/local-supabase";
import { readFixturePassword } from "../../scripts/lib/fixtures";
import { manageAccess } from "../../scripts/manage-access";

const { admin } = localClients();
const origin = "http://127.0.0.1:3100";
const password = readFixturePassword();
async function login(page: Page, email = "member@example.test", secret = password) {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill(email);
  await page.getByLabel("パスワード", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "ログイン", exact: true }).click();
  await expect(page).toHaveURL(/\/app$|\/login\?message=/);
}
async function userId(email: string) {
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  return data.users.find((user) => user.email === email)!.id;
}
async function mail(email: string) {
  type Message = { ID: string; To: { Address: string }[] };
  let id = "";
  await expect.poll(async () => {
    const list = await (await fetch("http://127.0.0.1:54324/api/v1/messages")).json();
    id = list.messages.find((message: Message) => message.To.some((to) => to.Address === email))?.ID ?? "";
    return Boolean(id);
  }).toBe(true);
  return await (await fetch(`http://127.0.0.1:54324/api/v1/message/${id}`)).json();
}
async function authCookie(context: BrowserContext) {
  const values = (await context.cookies()).filter(({ name }) => /^sb-.*-auth-token(?:\.\d+)?$/.test(name)).sort((a, b) => a.name.localeCompare(b.name));
  expect(values.length > 0).toBe(true);
  const encoded = values.map(({ value }) => value).join("");
  return { values, session: JSON.parse(Buffer.from(encoded.replace(/^base64-/, ""), "base64url").toString()) };
}

test("ログイン・ログアウト・自己編集・キャッシュ分離・セッション更新", async ({ page, browser, context }) => {
  await login(page, "member@example.test", "incorrect-password");
  await expect(page.getByRole("status")).toContainText("メールアドレスまたはパスワード");
  await login(page);
  await expect(page).toHaveURL(/\/app$/);
  const first = await page.request.get("/api/me");
  expect(first.status()).toBe(200);
  expect(first.headers()["cache-control"]).toContain("no-store");
  expect((await first.json()).member.display_name).toBe("テスト一般会員");
  const outsider = await browser.newContext();
  try {
    expect((await outsider.request.get(`${origin}/api/me`)).status()).toBe(401);
    const another = await outsider.newPage();
    await login(another, "operator@example.test");
    expect((await (await another.request.get("/api/me")).json()).member.display_name).toBe("テスト運用担当");
    expect((await (await page.request.get("/api/me")).json()).member.display_name).toBe("テスト一般会員");
  } finally { await outsider.close(); }
  expect((await page.request.patch("/api/me", { headers: { origin }, data: { status: "active", display_name: "不正" } })).status()).toBe(400);
  expect((await page.request.patch("/api/me", { headers: { origin: "https://attacker.example" }, data: { display_name: "不正" } })).status()).toBe(403);
  const edited = await page.request.patch("/api/me", { headers: { origin }, data: { display_name: "表示名テスト" } });
  expect(edited.status()).toBe(200);
  await page.request.patch("/api/me", { headers: { origin }, data: { display_name: "テスト一般会員" } });
  // 期限切れの保存セッションからrefresh token交換が行われ、Cookieが更新されることを確認。
  const before = await authCookie(context);
  before.session.expires_at = 1;
  const encoded = `base64-${Buffer.from(JSON.stringify(before.session)).toString("base64url")}`;
  await context.clearCookies();
  const cookieName = before.values[0].name.replace(/\.\d+$/, "");
  await context.addCookies([{ name: cookieName, value: encoded, url: origin }]);
  expect((await page.request.get("/api/me")).status()).toBe(200);
  const after = await authCookie(context);
  expect(after.session.refresh_token !== before.session.refresh_token).toBe(true);
  await page.goto("/app");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "ログアウト" }).click();
  await expect(page.getByRole("status")).toContainText("ログアウトしました");
  expect((await page.request.get("/api/me")).status()).toBe(401);
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login/);
});

test("API直接要求でも所属外と機密を拒否し、既存セッションの停止・退会・役割変更を反映", async ({ page, browser }) => {
  const memberId = await userId("member@example.test");
  const ids = [randomUUID(), randomUUID(), randomUUID()];
  await admin.from("access_resources").insert([
    { id: ids[0], visibility: "members" }, { id: ids[1], visibility: "department", department_id: "ai-data" }, { id: ids[2], visibility: "confidential" },
  ]);
  const outsider = await browser.newContext();
  try {
    await login(page);
    expect((await outsider.request.get(`${origin}/api/access/${ids[0]}`)).status()).toBe(401);
    expect((await page.request.get(`/api/access/${ids[0]}`)).status()).toBe(200);
    for (const id of ids.slice(1)) expect((await page.request.get(`/api/access/${id}`)).status()).toBe(404);
    await admin.from("resource_grants").insert({ resource_id: ids[2], member_id: memberId });
    expect((await page.request.get(`/api/access/${ids[2]}`)).status()).toBe(200);
    await admin.from("resource_grants").delete().eq("resource_id", ids[2]);
    expect((await page.request.get(`/api/access/${ids[2]}`)).status()).toBe(404);
    await admin.from("member_operation_roles").insert({ member_id: memberId, role: "operator" });
    expect((await (await page.request.get("/api/me")).json()).roles).toEqual([{ role: "operator" }]);
    await admin.from("member_operation_roles").delete().eq("member_id", memberId);
    expect((await (await page.request.get("/api/me")).json()).roles).toEqual([]);
    for (const status of ["suspended", "withdrawn"] as const) {
      await admin.from("members").update({ status }).eq("id", memberId);
      expect((await page.request.get("/api/me")).status()).toBe(403);
      expect((await page.request.get(`/api/access/${ids[0]}`)).status()).toBe(403);
    }
    await page.goto("/app");
    await expect(page.getByRole("status")).toContainText("会員ページを利用できません");
    await login(page, "suspended@example.test");
    await expect(page.getByRole("status")).toContainText("会員ページを利用できません");
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", memberId);
    await admin.from("member_operation_roles").delete().eq("member_id", memberId);
    await admin.from("access_resources").delete().in("id", ids);
    await outsider.close();
  }
});

test("招待メールの送信元・callback・再送・受諾・パスワード設定・使用済み拒否", async ({ page }) => {
  const email = `invite-${randomUUID()}@example.test`;
  const path = `supabase/.temp/invite-${randomUUID()}.json`;
  const input = { action: "invite", email, display_name: "招待テスト", origin, reason: "B04招待検証" };
  let id = "";
  try {
    writeFileSync(path, JSON.stringify(input), { mode: 0o600 });
    await manageAccess(path);
    id = await userId(email);
    const received = await mail(email);
    expect(received.From.Address).toBe("admin@email.com");
    expect(received.Subject).toContain("会員への招待");
    // 再送のレート制限間隔を満たす。ローカルテスト設定は2秒。
    await new Promise((resolve) => setTimeout(resolve, 2100));
    writeFileSync(path, JSON.stringify({ ...input, action: "resend" }));
    await manageAccess(path);
    const resent = await mail(email);
    const link = resent.HTML.match(/href="([^"]+)"/)![1].replaceAll("&amp;", "&");
    expect(new URL(link).origin).toBe(origin);
    expect(new URL(link).pathname).toBe("/auth/callback");
    await page.goto(link);
    await expect(page.getByRole("heading", { name: "招待の受け取り" })).toBeVisible();
    await page.reload(); // GETはトークンを消費しない。
    await page.getByRole("button", { name: "確認して続ける" }).click();
    await expect(page.getByRole("heading", { name: "パスワードを設定" })).toBeVisible();
    const secret = randomBytes(24).toString("base64url");
    await page.getByLabel("新しいパスワード").fill(secret);
    await page.getByLabel("パスワードの確認").fill(secret);
    await page.getByRole("button", { name: "パスワードを保存" }).click();
    await expect(page.getByRole("status")).toContainText("パスワードを設定しました");
    await login(page, email, secret);
    await expect(page).toHaveURL(/\/app$/);
    // 初回責任者任命と回収を開発者用CLIの実処理で確認する。
    const config = { action: "configure", member_id: id, display_name: "招待テスト", status: "active", departments: ["finance"], role: "operations_lead", scopes: [], reason: "B04初回責任者検証" };
    writeFileSync(path, JSON.stringify(config));
    await manageAccess(path);
    expect((await (await page.request.get("/api/me")).json()).roles).toEqual([{ role: "operations_lead" }]);
    writeFileSync(path, JSON.stringify({ ...config, role: null }));
    await manageAccess(path);
    expect((await (await page.request.get("/api/me")).json()).roles).toEqual([]);
    await page.getByRole("button", { name: "ログアウト" }).click();
    await expect(page.getByRole("status")).toContainText("ログアウトしました");
    await page.goto(link);
    await page.getByRole("button", { name: "確認して続ける" }).click();
    await expect(page.getByRole("status")).toContainText("リンクの期限が切れているか");
    const audit = await admin.from("access_audit").select("action").eq("member_id", id);
    expect(audit.data?.map(({ action }) => action)).toEqual(expect.arrayContaining(["invite", "resend", "configure_member"]));
  } finally { if (id) await admin.auth.admin.deleteUser(id); unlinkSync(path); }
});

test("再設定・期限切れ・再送・不正なcallbackの拒否", async ({ page }) => {
  const email = `recovery-${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  const id = created.data.user!.id;
  try {
    await page.goto("/auth/recover");
    await page.getByLabel("メールアドレス").fill(email);
    await page.getByRole("button", { name: "再設定メールを送信" }).click();
    await expect(page.getByRole("status")).toContainText("登録がある場合");
    const received = await mail(email);
    expect(received.Subject).toContain("パスワード再設定");
    const link = received.HTML.match(/href="([^"]+)"/)![1].replaceAll("&amp;", "&");
    // Auth側の実際の送信日時を過去にして、署名は正しいが期限切れのリンクを検証。
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("Invalid test user ID");
    execFileSync("docker", ["exec", "supabase_db_machine-web-develop", "psql", "-U", "postgres", "-d", "postgres", "-c", `update auth.users set recovery_sent_at = now() - interval '2 hours' where id = '${id}'`], { stdio: "pipe" });
    await page.goto(link);
    await page.getByRole("button", { name: "確認して続ける" }).click();
    await expect(page.getByRole("status")).toContainText("リンクの期限が切れているか");
    await page.getByLabel("メールアドレス").fill(email);
    await page.getByRole("button", { name: "再設定メールを送信" }).click();
    await expect(page.getByRole("status")).toContainText("登録がある場合");
    const resent = await mail(email);
    await page.goto(resent.HTML.match(/href="([^"]+)"/)![1].replaceAll("&amp;", "&"));
    await page.getByRole("button", { name: "確認して続ける" }).click();
    const secret = randomBytes(24).toString("base64url");
    await page.getByLabel("新しいパスワード").fill(secret);
    await page.getByLabel("パスワードの確認").fill(secret);
    await page.getByRole("button", { name: "パスワードを保存" }).click();
    await expect(page.getByRole("status")).toContainText("パスワードを設定しました");
    await page.goto("/auth/callback?type=signup&token_hash=invalid&next=https://attacker.example");
    await expect(page.getByRole("status")).toContainText("リンクの期限が切れているか");
    expect(new URL(page.url()).origin).toBe(origin);
  } finally { await admin.auth.admin.deleteUser(id); }
});

test("メール配送サーバー停止時は送信失敗を表示し、再試行への導線を保つ", async ({ page }) => {
  const email = `failure-${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  try {
    execFileSync("docker", ["stop", "supabase_inbucket_machine-web-develop"], { stdio: "pipe" });
    await page.goto("/auth/recover");
    await page.getByLabel("メールアドレス").fill(email);
    await page.getByRole("button", { name: "再設定メールを送信" }).click();
    await expect(page.getByRole("status")).toContainText("メールを送信できませんでした");
    await expect(page.getByRole("button", { name: "再設定メールを送信" })).toBeVisible();
  } finally {
    execFileSync("docker", ["start", "supabase_inbucket_machine-web-develop"], { stdio: "pipe" });
    await admin.auth.admin.deleteUser(created.data.user!.id);
  }
});

test("標準メールのPKCE再設定は同じブラウザーだけで完了し、GET・再利用・別ブラウザーを拒否", async ({ page, browser }) => {
  const email = `pkce-${randomUUID()}@example.test`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  const id = created.data.user!.id;
  const outsider = await browser.newContext();
  try {
    await page.goto("/auth/recover");
    await page.getByLabel("メールアドレス").fill(email);
    await page.getByRole("button", { name: "再設定メールを送信" }).click();
    await expect(page.getByRole("status")).toContainText("登録がある場合");
    const received = await mail(email);
    const customLink = new URL(received.HTML.match(/href="([^"]+)"/)![1].replaceAll("&amp;", "&"));
    // ローカルの独自テンプレートから同じトークンを取り、標準ConfirmationURLの実Auth経路を通す。
    const standardLink = new URL("/auth/v1/verify", readLocalStatus().url);
    standardLink.searchParams.set("token", customLink.searchParams.get("token_hash")!);
    standardLink.searchParams.set("type", "recovery");
    standardLink.searchParams.set("redirect_to", `${origin}/auth/callback`);
    await page.goto(standardLink.href);
    await expect(page).toHaveURL(/\/auth\/callback\?code=/);
    const callback = page.url();
    await expect(page.getByRole("button", { name: "確認して続ける" })).toBeVisible();
    await page.reload();
    // callbackのGETだけではログインセッションを作らない。
    expect((await page.context().cookies()).some(({ name }) => /^sb-.*-auth-token(?:\.\d+)?$/.test(name))).toBe(false);
    const another = await outsider.newPage();
    await another.goto(callback);
    await another.getByRole("button", { name: "確認して続ける" }).click();
    await expect(another.getByRole("status")).toContainText("リンクの期限が切れているか");
    await page.getByRole("button", { name: "確認して続ける" }).click();
    await expect(page.getByRole("heading", { name: "パスワードを設定" })).toBeVisible();
    const secret = randomBytes(24).toString("base64url");
    await page.getByLabel("新しいパスワード").fill(secret);
    await page.getByLabel("パスワードの確認").fill(secret);
    await page.getByRole("button", { name: "パスワードを保存" }).click();
    await expect(page.getByRole("status")).toContainText("パスワードを設定しました");
    const { data, error } = await localClients().publicClient().auth.signInWithPassword({ email, password: secret });
    expect(error).toBeNull();
    expect(data.user?.id).toBe(id);
    await page.goto(callback);
    await page.getByRole("button", { name: "確認して続ける" }).click();
    await expect(page.getByRole("status")).toContainText("リンクの期限が切れているか");
    await page.goto(`${origin}/auth/callback?code=${randomUUID()}&type=recovery&token_hash=${"a".repeat(30)}`);
    await expect(page.getByRole("button", { name: "確認して続ける" })).toHaveCount(0);
  } finally {
    await outsider.close();
    await admin.auth.admin.deleteUser(id);
  }
});
