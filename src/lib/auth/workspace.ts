import "server-only";
import { currentMember } from "./member";
import type { WorkspacePermissions } from "@/features/workspace/permissions";

export type Workspace = WorkspacePermissions & { displayName: string };

// 各ページの要求ごとに取得。永続するlayoutや共有キャッシュを認可に使わない。
export async function currentWorkspace(): Promise<{ ok: true; workspace: Workspace } | { ok: false; status: 401 | 403 | 503 }> {
  const result = await currentMember();
  if (!result.ok) return result;
  const signal = AbortSignal.timeout(10_000);
  const [memberships, roles, scopes] = await Promise.all([
    result.client.from("department_memberships").select("department_id").abortSignal(signal),
    result.client.from("member_operation_roles").select("role").abortSignal(signal),
    result.client.from("operator_department_scopes").select("department_id").abortSignal(signal),
  ]);
  if ([memberships, roles, scopes].some(({ error }) => error)) return { ok: false, status: 503 };
  return { ok: true, workspace: {
    displayName: result.member.display_name,
    memberships: memberships.data!.map(({ department_id }) => department_id),
    roles: roles.data!.map(({ role }) => role),
    scopes: scopes.data!.map(({ department_id }) => department_id),
  } };
}
