export function slackDmConfig(env: Record<string, string | undefined>) {
  if (env.CONTACT_SLACK_DM_ENABLED !== "1") return null;
  try {
    const invite = new URL(env.CONTACT_SLACK_INVITE_URL ?? "");
    if (invite.origin !== "https://join.slack.com" || !/^\/t\/[a-z0-9-]+\/shared_invite\/[A-Za-z0-9_~.-]+$/.test(invite.pathname)
      || invite.username || invite.password || invite.search || invite.hash) return null;
    const team = env.CONTACT_SLACK_TEAM_ID ?? "";
    const user = env.CONTACT_SLACK_DM_USER_ID ?? "";
    if (!/^T[A-Z0-9]{8,}$/.test(team) || !/^U[A-Z0-9]{8,}$/.test(user)) return null;
    const workspace = invite.pathname.split("/")[2];
    // 氏名は設定からも返さない。Slack公式のプロフィールリンクで名前検索を省く。
    return { inviteUrl: invite.href, profileUrl: `https://${workspace}.slack.com/team/${user}`,
      dmUrl: `slack://user?team=${team}&id=${user}` };
  } catch { return null; }
}
