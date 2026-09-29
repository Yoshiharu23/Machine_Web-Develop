import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { RetryButton } from "@/components/ui/retry-button";
import { MaterialPreview } from "@/components/materials/preview";
import { readLibraryMaterial } from "@/lib/auth/material-library";
import { typeLabels, categoryLabels, pdfPreviewUrl } from "@/features/materials/library";
import styles from "@/components/materials/library.module.css";
export const metadata = { title: "資料の詳細" }; // 資料名をメタデータや共有カードへ出さない。
export const dynamic = "force-dynamic";
async function Detail({ id }: { id: string }) {
  const result = await readLibraryMaterial(id);
  if (!result.ok) return <StatePanel title="この資料を利用できません" heading="h1"><p>資料が見つからないか、現在の閲覧権限では表示できません。一時的な障害の場合は再試行してください。</p><RetryButton /><p><Link href="/app/materials" prefetch={false}>資料一覧に戻る</Link></p></StatePanel>;
  const material = result.material;
  return <article className={styles.detail}>
    <span className={styles.type}>{typeLabels[material.file_type]}</span><h1>{material.title}</h1>
    <p className={styles.meta}>{material.academic_year === null ? "年度なし" : `${material.academic_year}年度`} · {categoryLabels[material.category_id as keyof typeof categoryLabels] ?? material.category_id}</p>
    <p className={styles.description}>{material.description || "説明はまだありません。"}</p>
    <ul className={styles.tags} aria-label="タグ">{material.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
    {pdfPreviewUrl(material.file_type, material.file_url) ? <MaterialPreview id={material.id} /> : <p>この資料は別タブで開いてご覧ください。</p>}
    <a className="button" href={`/api/materials/${material.id}/source`} target="_blank" rel="noopener noreferrer">{material.file_type === "colab" ? "Colabで開く" : material.file_type === "youtube" ? "YouTubeで開く" : "資料を別タブで開く"}（新しいタブ）</a>
    <p className={styles.meta}>開く際に閲覧権限を再確認します。外部サービス側でもログインが必要な場合があります。リンク切れや権限不足は運用担当へご確認ください。</p>
    <p><Link href="/app/materials" prefetch={false}>資料一覧に戻る</Link></p>
  </article>;
}
export default async function MaterialDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WorkspacePage path="/app/materials">{() => <Detail id={id} />}</WorkspacePage>;
}
