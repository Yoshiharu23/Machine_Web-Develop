import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { managedDepartments } from "@/features/workspace/permissions";
import { managedMaterials } from "@/lib/auth/material-management";
import styles from "@/components/materials/editor.module.css";

export const metadata = { title: "資料管理" };
async function MaterialList({ page }: { page: number }) {
  const result = await managedMaterials(page);
  if (!result.ok) return <StatePanel title="資料を取得できませんでした"><p>時間をおいて再読み込みしてください。権限が変更された場合は運用責任者へご確認ください。</p><Link href="/app/manage" prefetch={false}>運用管理へ戻る</Link></StatePanel>;
  return <>
    {result.data.items.length === 0 ? <StatePanel title="管理できる資料はありません"><p>担当範囲と閲覧許可のある資料がここに表示されます。</p></StatePanel>
      : <ul className={styles.list}>{result.data.items.map((material) => <li key={material.id} className={styles.item}>
        <h2>{material.title}</h2><p><span className={styles.badge}>{material.deleted_at ? "非表示" : material.source_status === "pending" ? "接続確認待ち" : "確認済み"}</span>更新：{new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeZone: "Asia/Tokyo" }).format(new Date(material.updated_at))}</p>
        <Link href={`/app/manage/materials/${material.id}`} prefetch={false}>{material.deleted_at ? "内容確認・復元" : "内容確認・編集"}</Link>
      </li>)}</ul>}
    <nav aria-label="資料管理のページ切り替え" className={styles.actions}>
      {page > 0 && <Link href={`/app/manage/materials?page=${page - 1}`} prefetch={false}>前のページ</Link>}
      {(page + 1) * 20 < result.data.total && <Link href={`/app/manage/materials?page=${page + 1}`} prefetch={false}>次のページ</Link>}
    </nav>
  </>;
}
export default async function MaterialsManagementPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const query = await searchParams;
  const requested = Number(query.page ?? 0);
  const page = Number.isInteger(requested) && requested >= 0 && requested <= 10000 ? requested : 0;
  return <WorkspacePage path="/app/manage" allow={(workspace) => managedDepartments(workspace).length > 0}>{() => <>
    <p className="eyebrow">MATERIAL MANAGEMENT</p><h1>資料管理</h1>
    <p>担当範囲の資料を登録・編集し、非表示や復元を行えます。</p>
    <p className={styles.note}>Drive接続は管理者への確認待ちです。新しい資料は確認待ちとして保存します。</p>
    <p><Link className="button" href="/app/manage/materials/new" prefetch={false}>資料を登録</Link></p>
    <MaterialList page={page} />
  </>}</WorkspacePage>;
}
