export function validateSlackContact(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const p = input as Record<string, unknown>;
  if (typeof p.request_id !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(p.request_id)
    || typeof p.nickname !== "string" || Array.from(p.nickname).length > 80 || typeof p.body !== "string" || !p.body.trim() || Array.from(p.body).length > 3000
    || p.consent !== true || (p.website !== undefined && p.website !== "")) return null;
  return { nonce: p.request_id, nickname: p.nickname.trim(), body: p.body.replace(/\r\n?/g, "\n").trim() };
}
