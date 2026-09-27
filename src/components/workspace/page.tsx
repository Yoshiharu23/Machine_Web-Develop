import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentWorkspace, type Workspace } from "@/lib/auth/workspace";
import { StatePanel } from "@/components/ui/state-panel";
import { MemberShell } from "./shell";
import { WorkspaceUnavailable } from "./fallback";

export async function WorkspacePage({ path, allow, children }: { path: string; allow?: (workspace: Workspace) => boolean; children: (workspace: Workspace) => ReactNode }) {
  const result = await currentWorkspace();
  if (!result.ok) {
    if (result.status === 503) return <WorkspaceUnavailable />;
    redirect(result.status === 401 ? "/login" : "/login?message=denied");
  }
  return <MemberShell workspace={result.workspace} path={path}>
    {allow && !allow(result.workspace)
      ? <StatePanel title="このページを利用する権限がありません。" heading="h1" label="ACCESS RESTRICTED">
        <p>所属部門や担当範囲をご確認ください。変更が必要な場合は運用責任者へご相談ください。</p>
        <Link className="button" href="/app" prefetch={false}>会員ホームに戻る</Link>
      </StatePanel>
      : children(result.workspace)}
  </MemberShell>;
}
