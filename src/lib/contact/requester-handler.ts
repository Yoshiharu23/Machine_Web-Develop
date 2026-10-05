import { cookies } from "next/headers";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { codeDigest, contactAdmin, sessionDigest } from "@/lib/contact/local";
import { validateContact, contactLength } from "@/features/contact/validation";
import { contactRuntime, contactOriginAllowed, contactEmailAllowed, contactCookieOptions } from "@/features/contact/runtime-config";
import { sendContactCode } from "@/features/contact/send-code";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function reply(body: unknown, status = 200) { return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } }); }

export async function handleContactRequest(request: Request, mode: "local" | "staging") {
  const config = contactRuntime(process.env, mode);
  if (!config) return reply({ error: "unavailable" }, 503);
  if (!contactOriginAllowed(request, config)) return reply({ error: "forbidden" }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "invalid" }, 415);
  // Content-Lengthを信用せず、実際に受け取るバイト数にも上限を設ける。
  const reader = request.body?.getReader();
  if (!reader) return reply({ error: "invalid" }, 400);
  let size = 0; const chunks: Uint8Array[] = [];
  try {
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength;
      if (size > 20_000) { await reader.cancel(); return reply({ error: "too_large" }, 413); } chunks.push(value); }
    const p = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!p || typeof p !== "object" || Array.isArray(p)) return reply({ error: "invalid" }, 400);
    const db = contactAdmin(config); const contactCookie = config.cookie; const jar = await cookies();
    if (p.action === "request_code") {
      const input = validateContact({ email: p.email, category: "other", body: "verification", nickname: "" });
      if (!input.ok) return reply({ error: "invalid_email" }, 400);
      // ローカルは架空メールのみ。共有検証は明示許可した参加者のみ。
      if (!contactEmailAllowed(input.value.email, config)) return reply({ error: mode === "local" ? "test_email_only" : "test_participant_only" }, 400);
      const challenge = randomUUID(); const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
      const result = await db.rpc("request_contact_code", { target_email: input.value.email, new_challenge: challenge, new_digest: codeDigest(challenge, code, config.secret) });
      if (result.error) return reply({ error: "unavailable" }, 503);
      if (!result.data) return reply({ error: "rate_limited" }, 429);
      try { await sendContactCode(config, input.value.email, code, challenge); }
      catch { await db.from("contact_challenges").update({ code_digest: null }).eq("challenge_id", challenge); return reply({ error: "mail_failed" }, 503); }
      return reply({ challenge });
    }
    if (p.action === "verify") {
      if (typeof p.challenge !== "string" || !uuid.test(p.challenge) || typeof p.code !== "string" || !/^\d{6}$/.test(p.code)) return reply({ error: "invalid_code" }, 400);
      if (mode === "staging") {
        const allowed = await db.from("contact_challenges").select("email").eq("challenge_id", p.challenge).maybeSingle();
        if (allowed.error) return reply({ error: "unavailable" }, 503);
        if (!allowed.data || !contactEmailAllowed(allowed.data.email, config)) return reply({ error: "invalid_code" }, 400);
      }
      const token = randomBytes(32).toString("hex");
      const result = await db.rpc("verify_contact_code", { challenge: p.challenge, supplied_digest: codeDigest(p.challenge, p.code, config.secret), session_digest: sessionDigest(token) });
      if (result.error) return reply({ error: "unavailable" }, 503);
      if (!result.data) return reply({ error: "invalid_code" }, 400);
      const previous = jar.get(contactCookie)?.value;
      if (previous) await db.from("contact_sessions").delete().eq("digest", sessionDigest(previous));
      jar.set(contactCookie, token, contactCookieOptions(config));
      return reply({ verified: true });
    }
    const token = jar.get(contactCookie)?.value;
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return reply({ error: "unauthorized" }, 401);
    if (p.action === "logout") {
      const result = await db.from("contact_sessions").delete().eq("digest", sessionDigest(token));
      if (result.error) return reply({ error: "unavailable" }, 503);
      jar.set(contactCookie, "", contactCookieOptions(config, 0));
      return reply({ logged_out: true });
    }
    if (mode === "staging") {
      const session = await db.from("contact_sessions").select("identity_id").eq("digest", sessionDigest(token)).gt("expires_at", new Date().toISOString()).maybeSingle();
      if (session.error) return reply({ error: "unavailable" }, 503);
      if (!session.data) return reply({ error: "unauthorized" }, 401);
      const identity = await db.from("contact_identities").select("email").eq("id", session.data.identity_id).maybeSingle();
      if (identity.error) return reply({ error: "unavailable" }, 503);
      if (!identity.data || !contactEmailAllowed(identity.data.email, config)) return reply({ error: "unauthorized" }, 401);
    }
    if (!["list", "read", "create", "reply", "seen"].includes(p.action)) return reply({ error: "invalid" }, 400);
    let payload: Record<string, unknown> = {};
    if (p.action === "create") {
      // メールと所有者はフォームから受け取らない。
      const valid = validateContact({ ...p, email: "verified@example.test" });
      if (!valid.ok || typeof p.request_id !== "string" || !uuid.test(p.request_id)) return reply({ error: "invalid" }, 400);
      payload = { category: valid.value.category, nickname: valid.value.nickname, body: valid.value.body, request_id: p.request_id };
    }
    if (p.action === "read" || p.action === "reply" || p.action === "seen") {
      if (typeof p.id !== "string" || !uuid.test(p.id)) return reply({ error: "invalid" }, 400);
      payload = { id: p.id };
    }
    if (p.action === "seen") {
      if (!Array.isArray(p.message_ids) || p.message_ids.length > 500 || !p.message_ids.every((id: unknown) => typeof id === "string" && uuid.test(id))) return reply({ error: "invalid" }, 400);
      payload.message_ids = p.message_ids;
    }
    if (p.action === "reply") {
      if (typeof p.body !== "string" || !p.body.trim() || contactLength(p.body) > 3000 || typeof p.request_id !== "string" || !uuid.test(p.request_id)) return reply({ error: "invalid" }, 400);
      payload = { ...payload, body: p.body.replace(/\r\n?/g,"\n"), request_id: p.request_id };
    }
    const result = await db.rpc("contact_session_action", { session_digest: sessionDigest(token), operation: p.action, payload });
    if (result.error) return reply({ error: result.error.code === "42501" ? "verify_again" : result.error.code === "P0001" ? "rate_limited" : "save_failed" }, result.error.code === "P0001" ? 429 : 400);
    const data = result.data as { error?: string };
    return reply(data, data.error ? data.error === "unauthorized" ? 401 : data.error === "rate_limited" ? 429 : 400 : 200);
  } catch { return reply({ error: "invalid_or_unavailable" }, 400); }
}
