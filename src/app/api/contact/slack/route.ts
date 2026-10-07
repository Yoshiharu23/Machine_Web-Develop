import { slackContactConfig } from "@/features/contact-slack/config";
import { boundedBody, claimCode, claimDigest } from "@/features/contact-slack/security";
import { validateSlackContact } from "@/features/contact-slack/validation";
import { slackContactDb } from "@/lib/contact-slack/db";
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  const config = slackContactConfig(process.env); if (!config) return reply({ error: "unavailable" }, 503);
  if (request.headers.get("origin") !== config.origin || request.headers.get("host") !== new URL(config.origin).host) return reply({ error: "forbidden" }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply({ error: "invalid" }, 415);
  try {
    const input = validateSlackContact(JSON.parse(await boundedBody(request))); if (!input) return reply({ error: "invalid" }, 400);
    const code = claimCode(input.nonce, config.claimSecret);
    const r = await slackContactDb(config).rpc("submit_slack_contact", { nonce: input.nonce, claim_hash: claimDigest(code), display_name: input.nickname, message_body: input.body });
    if (r.error) return reply({ error: "unavailable" }, 503);
    const data = r.data as { id?: string; error?: string };
    if (data.error) return reply({ error: data.error }, data.error === "rate_limited" ? 429 : 409);
    return reply({ code, inviteUrl: config.inviteUrl });
  } catch { return reply({ error: "unavailable" }, 400); }
}
