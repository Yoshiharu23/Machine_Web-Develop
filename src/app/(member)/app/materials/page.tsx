import Link from "next/link";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { RetryButton } from "@/components/ui/retry-button";
import { departments } from "@/features/departments/data";
import { materialCategories } from "@/features/materials/validation";
import { categoryLabels, typeLabels, libraryUrl, parseLibraryFilters, type LibraryFilters } from "@/features/materials/library";
import { searchLibrary } from "@/lib/auth/material-library";
import { searchAndSummarizeMaterialContent } from "@/lib/auth/material-search";
import { DriveConnection } from "@/components/materials/drive-connection";
import styles from "@/components/materials/library.module.css";

export const metadata = { title: "資料ライブラリ" };
export const dynamic = "force-dynamic";
function ContentSearch({ keyword }: { keyword: string }) {
  return <form action="/app/materials" method="get" className={styles.filters} aria-label="本文検索">
    <label className={styles.keyword}>AI検索（検証版）<input name="content" maxLength={200} defaultValue={keyword} placeholder="資料の本文を自然文で検索" /></label>
    <div className={styles.actions}><button className="button">本文を検索する</button><Link href="/app/materials" prefetch={false}>本文検索をクリア</Link></div>
  </form>;
}
async function ContentResults({ keyword }: { keyword: string }) {
  if (!keyword) return null;
  const result = await searchAndSummarizeMaterialContent(keyword);
  if (!result.ok) return <StatePanel title="本文検索を利用できません"><p>時間をおいて再試行してください。</p></StatePanel>;
  if (result.data.items.length === 0) return <StatePanel title="本文に該当する資料はありません"><p>検索語を変えてお試しください。閲覧できる確認済み資料だけが対象です。</p></StatePanel>;
  return <section aria-label="本文検索結果"><h2>本文検索結果（{result.data.total}件）</h2><ul className={styles.results}>{result.data.items.map((item) => <li key={item.id} className={styles.card}>
    <h3><Link href={`/app/materials/${item.id}`} prefetch={false}>{item.title}</Link></h3>
    <p className={styles.meta}>関連度：{item.score}</p>
    <p><strong>要約（検証版）</strong><br />{item.summary}</p>
    {item.matches.map((match, index) => <blockquote key={`${item.id}-${index}`} className={styles.description}>{match.section_title && <strong>{match.section_title} </strong>}{match.page_number && `p.${match.page_number} `}{match.content}</blockquote>)}
    <Link className="button" href={`/api/materials/${item.id}/source`} prefetch={false}>Driveで開く</Link>
  </li>)}</ul></section>;
}
function Filters({ filters }: { filters: LibraryFilters }) {
  return <form action="/app/materials" method="get" className={styles.filters} aria-label="資料の検索条件">
    <label className={styles.keyword}>キーワード<input name="q" maxLength={100} defaultValue={filters.q} placeholder="タイトル・説明・タグから検索" /></label>
    <label><span id="library-department-label">部門</span><select name="department" aria-labelledby="library-department-label" defaultValue={filters.department}><option value="">すべての部門</option><option value="common">全部門共通</option>{departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
    <label>年度<input name="year" maxLength={4} defaultValue={filters.year === "none" ? "なし" : filters.year} placeholder="例：2026、なし（空欄はすべて）" /></label>
    <label><span id="library-category-label">カテゴリ</span><select name="category" aria-labelledby="library-category-label" defaultValue={filters.category}><option value="">すべてのカテゴリ</option>{materialCategories.map((id) => <option key={id} value={id}>{categoryLabels[id]}</option>)}</select></label>
    <label>タグ<input name="tag" maxLength={40} defaultValue={filters.tag} placeholder="タグ名と完全一致" /></label>
    <label><span id="library-sort-label">並び順</span><select name="sort" aria-labelledby="library-sort-label" defaultValue={filters.sort}><option value="newest">新着順</option><option value="oldest">古い順</option></select></label>
    <div className={styles.actions}><button className="button">検索する</button><Link href="/app/materials" prefetch={false}>条件をクリア</Link></div>
  </form>;
}
async function Results({ filters }: { filters: LibraryFilters }) {
  const result = await searchLibrary(filters);
  if (!result.ok) return <StatePanel title="資料を読み込めませんでした"><p>時間をおいて再試行してください。権限が変更された場合はログインし直してください。</p><RetryButton /></StatePanel>;
  const { items, total } = result.data;
  return <>
    <p role="status">閲覧できる資料：{total}件{total > 0 && ` ／ ${filters.page}ページ目`}</p>
    {items.length === 0 ? <StatePanel title="該当する資料はありません"><p>検索条件を変えるか、最初のページに戻ってお試しください。閲覧できる確認済みの資料だけが表示されます。</p><Link href={libraryUrl(filters, 1)} prefetch={false}>最初のページへ</Link></StatePanel>
      : <ul className={styles.results}>{items.map((item) => <li key={item.id} className={styles.card}>
        <span className={styles.type}>{typeLabels[item.file_type]}</span>
        <h2><Link href={`/app/materials/${item.id}`} prefetch={false}>{item.title}</Link></h2>
        <p className={styles.meta}>{item.academic_year === null ? "年度なし" : `${item.academic_year}年度`} · {categoryLabels[item.category_id as keyof typeof categoryLabels] ?? item.category_id}<br />{item.department_ids.length ? item.department_ids.map((id) => departments.find((d) => d.id === id)?.name).join(" / ") : "全部門共通"}</p>
        <p className={`${styles.description} ${styles.excerpt}`}>{item.description}</p>
        <ul className={styles.tags} aria-label="タグ">{item.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
        <p className={styles.meta}>登録：{new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeZone: "Asia/Tokyo" }).format(new Date(item.created_at))}</p>
        <Link className="button" href={`/api/materials/${item.id}/source`} prefetch={false} target="_blank" rel="noopener noreferrer">Driveで開く（新しいタブ）</Link>
      </li>)}</ul>}
    <nav aria-label="資料のページ切り替え" className={styles.actions}>
      {filters.page > 1 && <Link href={libraryUrl(filters, filters.page - 1)} prefetch={false}>前のページ</Link>}
      {filters.page * 12 < total && <Link href={libraryUrl(filters, filters.page + 1)} prefetch={false}>次のページ</Link>}
    </nav>
  </>;
}
export default async function MaterialsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const content = typeof params.content === "string" ? params.content.trim() : "";
  const parsed = parseLibraryFilters(params);
  return <WorkspacePage path="/app/materials">{() => <>
    <p className="eyebrow">LIBRARY</p><h1>資料ライブラリ</h1><p>部門の学びを探して、次の活動につなげましょう。</p>
    <DriveConnection />
    <ContentSearch keyword={content} />
    <ContentResults keyword={content} />
    {parsed.ok ? <><Filters key={libraryUrl(parsed.filters)} filters={parsed.filters} /><Results filters={parsed.filters} /></> : <StatePanel title="検索条件を確認してください"><p>年度は1900〜9999、年度なしは「なし」と入力してください。キーワードは100文字、タグは40文字までです。</p><Link href="/app/materials" prefetch={false}>検索条件をリセット</Link></StatePanel>}
  </>}</WorkspacePage>;
}
