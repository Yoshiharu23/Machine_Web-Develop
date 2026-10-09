import { createHash, createHmac, timingSafeEqual } from "node:crypto";
export const claimCode = (nonce: string, secret: string) => createHmac("sha256", secret).update(`slack-contact:${nonce}`).digest("hex").slice(0, 24);
export const claimDigest = (code: string) => createHash("sha256").update(code).digest("hex");
export function validSlackSignature(body: string, timestamp: string | null, signature: string | null, secret: string, now = Date.now()) {
  if (!timestamp || !/^\d{10}$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300 || !signature || !/^v0=[a-f0-9]{64}$/.test(signature)) return false;
  const expected = `v0=${createHmac("sha256", secret).update(`v0:${timestamp}:${body}`).digest("hex")}`;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
export async function boundedBody(request: Request, limit = 20000) {
  const reader = request.body?.getReader(); if (!reader) throw new Error("Invalid body");
  const chunks: Uint8Array[] = []; let size = 0; let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => {}); }, 2000);
  try {
    while (true) { const r = await reader.read(); if (r.done) break; size += r.value.byteLength; if (size > limit) { void reader.cancel().catch(() => {}); throw new Error("Invalid body"); } chunks.push(r.value); }
    if (timedOut) throw new Error("Invalid body");
    return Buffer.concat(chunks).toString("utf8");
  } finally { clearTimeout(timer); reader.releaseLock(); }
}
