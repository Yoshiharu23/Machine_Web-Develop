import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WorkspacePage } from "@/components/workspace/page";
import { StatePanel } from "@/components/ui/state-panel";
import { departments } from "@/features/departments/data";
import { canReadDepartment } from "@/features/workspace/permissions";
import styles from "@/components/workspace/workspace.module.css";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: departments.find(({ id }) => id === slug)?.name ?? "部門が見つかりません" };
}
export default async function DepartmentPage({ params }: Props) {
  const { slug } = await params;
  const department = departments.find(({ id }) => id === slug);
  if (!department) notFound();
  return <WorkspacePage path={`/app/departments/${slug}`} allow={(workspace) => canReadDepartment(workspace, slug)}>{() => <>
    <nav aria-label="パンくずリスト"><ol className={styles.breadcrumb}><li><Link href="/app" prefetch={false}>会員ホーム</Link></li><li aria-hidden="true">/</li><li aria-current="page">{department.name}</li></ol></nav>
    <header className={styles.intro}><p className="eyebrow">{department.number} / {department.english}</p><h1>{department.name}</h1><p>{department.description}</p></header>
    <StatePanel title="部門の情報を準備しています">
      <p>部門の資料や活動情報は、準備が整い次第掲載します。</p>
      <Link href="/app" prefetch={false}>会員ホームに戻る</Link>
    </StatePanel>
  </>}</WorkspacePage>;
}
