import { readSupabasePublicConfig } from "../../lib/supabase/config.ts";
export type SlackContactConfig = { dbUrl: string; dbKey: string; origin: string; inviteUrl: string; team: string; app: string; signingSecret: string; claimSecret: string; botToken: string; staff: string[]; local: boolean };
export function slackContactConfig(env: Record<string, string | undefined>): SlackContactConfig | null {
  try {
    if (env.CONTACT_SLACK_DM_ENABLED === "1") return null;
    if (env.CONTACT_SLACK_ENABLED !== "1") return null;
    const local = env.NODE_ENV === "development" && env.NEXT_PUBLIC_APP_ENV === "local";
    if (!local && env.NEXT_PUBLIC_APP_ENV !== "staging") return null;
    const pub = readSupabasePublicConfig({ environment: local ? "local" : "staging", url: env.NEXT_PUBLIC_SUPABASE_URL, publishableKey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, projectRef: env.NEXT_PUBLIC_SUPABASE_PROJECT_REF });
    const dbKey = env.CONTACT_SLACK_DB_KEY ?? "";
    if (!dbKey || (!local && !/^sb_secret_[A-Za-z0-9_-]+$/.test(dbKey))) return null;
    const origin = new URL(env.APP_ORIGIN ?? "");
    if (origin.origin !== env.APP_ORIGIN || (local ? origin.origin !== "http://127.0.0.1:3103" : origin.protocol !== "https:") || origin.username || origin.password) return null;
    const invite = new URL(env.CONTACT_SLACK_INVITE_URL ?? "");
    if (invite.origin !== "https://join.slack.com" || !/^\/t\/[a-z0-9-]+\/shared_invite\/[A-Za-z0-9_~.-]+$/.test(invite.pathname) || invite.search || invite.hash || invite.username || invite.password) return null;
    const team = env.CONTACT_SLACK_TEAM_ID ?? "", app = env.CONTACT_SLACK_APP_ID ?? "";
    const signingSecret = env.CONTACT_SLACK_SIGNING_SECRET ?? "", claimSecret = env.CONTACT_SLACK_CLAIM_SECRET ?? "", botToken = env.CONTACT_SLACK_BOT_TOKEN ?? "";
    const staff = [...new Set((env.CONTACT_SLACK_STAFF_IDS ?? "").split(",").map(s => s.trim()))];
    if (!/^T[A-Z0-9]{8,}$/.test(team) || !/^A[A-Z0-9]{8,}$/.test(app) || !/^[a-f0-9]{32}$/i.test(signingSecret) || !/^[a-f0-9]{64}$/i.test(claimSecret)
      || !/^xoxb-[A-Za-z0-9-]+$/.test(botToken) || staff.length > 10 || staff.some(s => !/^U[A-Z0-9]{8,}$/.test(s))) return null;
    return { dbUrl: pub.url, dbKey, origin: origin.origin, inviteUrl: invite.href, team, app, signingSecret, claimSecret, botToken, staff, local };
  } catch { return null; }
}
