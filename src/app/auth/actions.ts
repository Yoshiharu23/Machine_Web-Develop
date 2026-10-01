"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { callbackOrigin, validEmail } from "@/lib/auth/validation";

function field(form: FormData, key: string) { return String(form.get(key) ?? ""); }

export async function login(form: FormData) {
  const email = field(form, "email").trim();
  const password = field(form, "password");
  if (!validEmail(email) || !password || password.length > 256) redirect("/login?message=credentials");
  let message = "";
  try {
    const client = await createSupabaseServerClient(true);
    const result = await client.auth.signInWithPassword({ email, password });
    if (result.error) message = result.error.status && result.error.status < 500 ? "credentials" : "unavailable";
    else {
      const member = await client.from("members").select("id").eq("id", result.data.user.id).maybeSingle();
      if (member.error || !member.data) {
        await client.auth.signOut({ scope: "local" });
        message = member.error ? "unavailable" : "denied";
      }
    }
  } catch { message = "unavailable"; }
  redirect(message ? `/login?message=${message}` : "/app");
}

export async function logout() {
  let failed = false;
  try {
    const client = await createSupabaseServerClient(true);
    failed = Boolean((await client.auth.signOut({ scope: "local" })).error);
  } catch { failed = true; }
  redirect(failed ? "/login?message=unavailable" : "/login?message=logout");
}

export async function requestPassword(form: FormData) {
  let message = "sent";
  const email = field(form, "email").trim();
  if (!validEmail(email)) redirect("/auth/recover?message=send");
  try {
    const origin = callbackOrigin((await headers()).get("origin"));
    const client = await createSupabaseServerClient(true);
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback` });
    if (error) message = "send";
  } catch { message = "send"; }
  redirect(`/auth/recover?message=${message}`);
}

export async function confirmLink(form: FormData) {
  const token_hash = field(form, "token_hash");
  const type = field(form, "type");
  if (!/^[a-zA-Z0-9_-]{20,200}$/.test(token_hash) || (type !== "invite" && type !== "recovery")) redirect("/auth/recover?message=invalid");
  let failed = false;
  try {
    const client = await createSupabaseServerClient(true);
    failed = Boolean((await client.auth.verifyOtp({ token_hash, type })).error);
  } catch { failed = true; }
  redirect(failed ? "/auth/recover?message=invalid" : "/auth/password");
}

// 標準メールのPKCE callback。送信を依頼したブラウザーのverifier Cookieが必要。
// GETでは交換せず、確認ボタンのPOSTでのみセッションを作る。
export async function confirmRecoveryCode(form: FormData) {
  const code = field(form, "code");
  if (!/^[a-zA-Z0-9_-]{20,200}$/.test(code)) redirect("/auth/recover?message=invalid");
  let failed = false;
  try {
    const client = await createSupabaseServerClient(true);
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    failed = Boolean(error || !data.session);
  } catch { failed = true; }
  redirect(failed ? "/auth/recover?message=invalid" : "/auth/password");
}

export async function savePassword(form: FormData) {
  const password = field(form, "password");
  if (password.length < 12 || password.length > 256 || password !== field(form, "confirmation")) redirect("/auth/password?message=password");
  let message = "";
  try {
    const client = await createSupabaseServerClient(true);
    const { data: { user } } = await client.auth.getUser();
    if (!user) message = "invalid";
    else if ((await client.auth.updateUser({ password })).error) message = "unavailable";
    else if ((await client.auth.signOut({ scope: "global" })).error) message = "unavailable";
  } catch { message = "unavailable"; }
  redirect(message ? `/auth/password?message=${message}` : "/login?message=saved");
}
