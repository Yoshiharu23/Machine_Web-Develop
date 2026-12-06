import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const environments = {
  staging: { service: "srv-dav60uvlk1mc73f0r290", project: "afyqdlzryonojsrsriek" },
  production: { service: "srv-dc7ap0mtlv9c73dtcilg", project: "glvbcpbwtzwbbahjshwo" },
};

type Plan = {
  format_version?: string;
  complete?: boolean;
  errored?: boolean;
  resource_changes?: {
    mode?: string;
    address: string;
    change?: {
      actions?: string[];
      before?: { id?: string };
      after?: { id?: string; project_ref?: string };
      importing?: { id?: string };
    };
  }[];
};

// JSON/値は出力せず、許可されたresource addressとactionだけを返す。
export function checkPlan(input: unknown, environment: string): string[] {
  const plan = input as Plan | null;
  const target = Object.hasOwn(environments, environment) ? environments[environment as keyof typeof environments] : null;
  if (!target || !plan || plan.errored || !/^1\./.test(plan.format_version ?? "") ||
      !Array.isArray(plan.resource_changes) || plan.resource_changes.length !== 2 ||
      plan.complete !== true) {
    throw new Error("環境またはplanの形式・完了状態が不正です。");
  }
  const allowed = new Map([
    ["module.environment.render_web_service.app", target.service],
    ["module.environment.supabase_settings.auth", target.project],
  ]);
  const summary = [];
  for (const resource of plan.resource_changes) {
    const id = allowed.get(resource.address);
    const change = resource.change;
    const action = change?.actions;
    if (!id || !change || resource.mode !== "managed" || !Array.isArray(action) ||
        action.length !== 1 || !["no-op", "update"].includes(action[0])) {
      throw new Error("作成・削除・置換・想定外のresourceを含むため停止します。");
    }
    const ids = [change.before?.id, change.after?.id, change.importing?.id].filter(v => v != null);
    if (ids.length === 0 || ids.some(value => value !== id) ||
        resource.address.endsWith("supabase_settings.auth") && change.after?.project_ref !== target.project) {
      throw new Error("取り込み対象IDが環境と一致しません。");
    }
    allowed.delete(resource.address);
    summary.push(resource.address + ": " + action[0] + (change.importing ? " (import)" : ""));
  }
  if (allowed.size) throw new Error("必須resourceが不足しています。");
  return summary;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [environment, file] = process.argv.slice(2);
  if (!Object.hasOwn(environments, environment) || !file || process.argv.length !== 4) {
    console.error("使い方: node scripts/check-terraform-plan.ts staging|production <保存したplanファイル>");
    process.exitCode = 1;
  } else {
    try {
      const raw = execFileSync(process.env.TERRAFORM_BIN || "terraform", ["show", "-json", file], {
        encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 32 * 1024 * 1024,
      });
      for (const line of checkPlan(JSON.parse(raw), environment)) console.log(line);
      console.log("作成・削除・環境取り違えなし。設定内容のレビューは別途必要です。applyは実行していません。");
    } catch {
      // provider errors / plan JSON can contain secrets; never echo the raw error.
      console.error("planを確認できないか、作成・削除・対象IDの不一致があります。適用せず、保護された端末で確認してください。");
      process.exitCode = 1;
    }
  }
}
