import type { SlackContactConfig } from "../../src/features/contact-slack/config.ts";
export type SlackContactJob = { id: string; nickname: string; body: string; slack_user_id: string; channel_id: string | null; lease_token: string; state: string; closed_by?: string | null };
type Channel = { id: string; name: string; creator: string; is_private: boolean; is_shared?: boolean; is_ext_shared?: boolean; is_org_shared?: boolean; is_archived?: boolean };
type Result = { ok?: boolean; error?: string; team_id?: string; user_id?: string; channel?: Channel; channels?: Channel[]; members?: string[]; response_metadata?: { next_cursor?: string }; user?: { id: string; team_id: string; deleted?: boolean; is_bot?: boolean; is_app_user?: boolean } };
export function slackContactDelivery(config: SlackContactConfig, request: typeof fetch = fetch) {
  return async (job: SlackContactJob, checkpoint: (channel: string | null) => Promise<void>) => {
    const deadline = AbortSignal.timeout(45000);
    async function api(method: string, data: Record<string, unknown> = {}) {
      const r = await request(`https://slack.com/api/${method}`, { method: "POST", redirect: "error", signal: AbortSignal.any([deadline, AbortSignal.timeout(5000)]),
        headers: { "Content-Type": "application/json; charset=utf-8", Authorization: `Bearer ${config.botToken}` }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error("Slack delivery failed");
      const result = await r.json() as Result;
      if (!result.ok) throw new Error(result.error === "name_taken" ? "name_taken" : "Slack delivery failed");
      return result;
    }
    const auth = await api("auth.test");
    if (auth.team_id !== config.team || !auth.user_id || !/^U[A-Z0-9]{8,}$/.test(auth.user_id)) throw new Error("Slack workspace mismatch");
    if (job.state === "closing") {
      if (!job.channel_id || !job.closed_by || !config.staff.includes(job.closed_by)) throw new Error("Invalid closing actor");
      const actor = (await api("users.info", { user: job.closed_by })).user;
      if (!actor || actor.id !== job.closed_by || actor.team_id !== config.team || actor.deleted || actor.is_bot) throw new Error("Inactive closing actor");
      const c = (await api("conversations.info", { channel: job.channel_id })).channel;
      if (!c || c.id !== job.channel_id || c.name !== `contact-${job.id}` || c.creator !== auth.user_id || !c.is_private || c.is_shared || c.is_ext_shared || c.is_org_shared) throw new Error("Unsafe channel");
      await checkpoint(job.channel_id);
      if (!c.is_archived) await api("conversations.archive", { channel: job.channel_id });
      return job.channel_id;
    }
    if (config.staff.includes(job.slack_user_id) || job.slack_user_id === auth.user_id) throw new Error("Invalid requester");
    for (const user of [job.slack_user_id, ...config.staff]) {
      const r = await api("users.info", { user });
      if (r.user?.id !== user || r.user.team_id !== config.team || r.user.deleted || r.user.is_bot || r.user.is_app_user) throw new Error("Invalid member");
    }
    const name = `contact-${job.id}`;
    let channel = job.channel_id;
    if (!channel) {
      await checkpoint(null);
      try { channel = (await api("conversations.create", { name, is_private: true })).channel?.id ?? null; }
      catch (e) {
        if (!(e instanceof Error) || e.message !== "name_taken") throw e;
        let cursor = "";
        for (let page = 0; page < 10; page++) {
          const r = await api("conversations.list", { types: "private_channel", exclude_archived: true, limit: 200, cursor });
          channel = r.channels?.find(c => c.name === name)?.id ?? null;
          cursor = r.response_metadata?.next_cursor ?? "";
          if (channel || !cursor) break;
        }
      }
    }
    if (!channel || !/^[CG][A-Z0-9]{8,}$/.test(channel)) throw new Error("Missing channel");
    async function verifyChannel() {
      const c = (await api("conversations.info", { channel })).channel;
      if (!c || c.id !== channel || c.name !== name || c.creator !== auth.user_id || !c.is_private || c.is_shared || c.is_ext_shared || c.is_org_shared || c.is_archived) throw new Error("Unsafe channel");
      let cursor = ""; const members: string[] = [];
      for (let page = 0; page < 10; page++) {
        const r = await api("conversations.members", { channel, limit: 200, cursor });
        if (!Array.isArray(r.members)) throw new Error("Missing members");
        members.push(...r.members); cursor = r.response_metadata?.next_cursor ?? "";
        if (!cursor) return members;
      }
      throw new Error("Too many members");
    }
    let members = await verifyChannel();
    const allowed = new Set([auth.user_id, job.slack_user_id, ...config.staff]);
    if (members.some(id => !allowed.has(id))) throw new Error("Unexpected channel member");
    await checkpoint(channel);
    const missing = [job.slack_user_id, ...config.staff].filter(id => !members.includes(id));
    if (missing.length) await api("conversations.invite", { channel, users: missing.join(",") });
    members = await verifyChannel();
    if (members.some(id => !allowed.has(id)) || [...allowed].some(id => !members.includes(id))) throw new Error("Unexpected channel member");
    await checkpoint(channel);
    await api("chat.postMessage", { channel, client_msg_id: job.id, text: "問い合わせの専用チャンネルを作成しました。", unfurl_links: false, unfurl_media: false,
      blocks: [{ type: "section", text: { type: "mrkdwn", text: `${config.staff.map(id => `<@${id}>`).join(" ")} 新しい相談です。このチャンネルで対応してください。` } },
        { type: "section", text: { type: "plain_text", text: `呼び名：${job.nickname || "未入力"}` } },
        ...Array.from({ length: Math.ceil(Array.from(job.body).length / 1500) }, (_, i) => ({ type: "section", text: { type: "plain_text", text: Array.from(job.body).slice(i * 1500, (i + 1) * 1500).join("") } }))] });
    return channel;
  };
}
