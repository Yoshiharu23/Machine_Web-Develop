import { WorkspacePage } from "@/components/workspace/page";
import { DriveConnection } from "@/components/materials/drive-connection";

export const metadata = { title: "資料ライブラリ" };
export const dynamic = "force-dynamic";

export default function MaterialsPage() {
  return <WorkspacePage path="/app/materials">{() => <>
    <p className="eyebrow">LIBRARY</p>
    <h1>資料ライブラリ</h1>
    <p>Google Driveから取り込んだ資料を検索できます。</p>
    <DriveConnection />
  </>}</WorkspacePage>;
}
