export function slackDmConfig(env: Record<string, string | undefined>) {
  if (env.CONTACT_SLACK_DM_ENABLED !== "1") return null;
  try {
    const invite = new URL(env.CONTACT_SLACK_INVITE_URL ?? "");
    if (invite.origin !== "https://join.slack.com" || !/^\/t\/[a-z0-9-]+\/shared_invite\/[A-Za-z0-9_~.-]+$/.test(invite.pathname)
      || invite.username || invite.password || invite.search || invite.hash) return null;
    const team = env.CONTACT_SLACK_TEAM_ID ?? "";
    const user = env.CONTACT_SLACK_DM_USER_ID ?? "";
    const name = (env.CONTACT_SLACK_DM_NAME ?? "").trim();
    if (!/^T[A-Z0-9]{8,}$/.test(team) || !/^U[A-Z0-9]{8,}$/.test(user) || !name || name.length > 80 || /[\r\n]/.test(name)) return null;
    return { inviteUrl: invite.href, name, workspaceUrl: `https://app.slack.com/client/${team}`,
      dmUrl: `slack://user?team=${team}&id=${user}` };
  } catch { return null; }
}
