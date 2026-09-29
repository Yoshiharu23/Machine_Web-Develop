import { WorkspacePage } from "@/components/workspace/page";
import { MaterialEditor } from "@/components/materials/editor";
import { managedDepartments } from "@/features/workspace/permissions";
export const metadata = { title: "資料を登録" };
export default function NewMaterialPage() {
  return <WorkspacePage path="/app/manage" allow={(workspace) => managedDepartments(workspace).length > 0}>{(workspace) => <>
    <p className="eyebrow">NEW MATERIAL</p><h1>資料を登録</h1>
    <MaterialEditor scopes={workspace.scopes} lead={workspace.roles.includes("operations_lead")} />
  </>}</WorkspacePage>;
}
