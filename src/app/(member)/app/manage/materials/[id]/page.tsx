import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { MaterialEditor, MaterialStatusForm } from "@/components/materials/editor";
import { managedDepartments } from "@/features/workspace/permissions";
import { isUuid } from "@/features/materials/management";
import { managedMaterials } from "@/lib/auth/material-management";
import styles from "@/components/materials/editor.module.css";
export const metadata = { title: "資料の編集" };
async function Detail({ id, saved, scopes, lead }: { id: string; saved: boolean; scopes: string[]; lead: boolean }) {
  const result = isUuid(id) ? await managedMaterials(0, id) : null;
  const material = result?.ok ? result.data.items[0] : null;
  if (!material) return <StatePanel title="この資料を利用できません"><p>資料が見つからないか、担当範囲・閲覧許可がありません。一時的な接続障害の場合は時間をおいて再試行してください。</p><Link href="/app/manage/materials" prefetch={false}>管理一覧に戻る</Link></StatePanel>;
  return <>
    {saved && <p role="status">保存しました。</p>}
    <p><span className={styles.badge}>{material.deleted_at ? "非表示" : material.source_status === "pending" ? "接続確認待ち" : "確認済み"}</span>{material.title}</p>
    {material.deleted_at ? <p>編集する場合は、先に資料を復元してください。</p> : <MaterialEditor key={material.revision} material={material} scopes={scopes} lead={lead} />}
    <MaterialStatusForm key={`status-${material.revision}`} material={material} />
    <p><Link href="/app/manage/materials" prefetch={false}>管理一覧へ</Link></p>
  </>;
}
export default async function EditMaterialPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params; const { saved } = await searchParams;
  return <WorkspacePage path="/app/manage" allow={(workspace) => managedDepartments(workspace).length > 0}>{(workspace) => <>
    <p className="eyebrow">EDIT MATERIAL</p><h1>資料の編集</h1>
    <Detail id={id} saved={saved === "1"} scopes={workspace.scopes} lead={workspace.roles.includes("operations_lead")} />
  </>}</WorkspacePage>;
}
