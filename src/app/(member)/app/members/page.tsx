import type { Metadata } from 'next';
import Link from 'next/link';
import { WorkspacePage } from '@/components/workspace/page';
import { StatePanel } from '@/components/ui/state-panel';
import { currentMember } from '@/lib/auth/member';
import { departments } from '@/features/departments/data';
import { studyYears } from '@/features/profile/validation';
import { MemberAvatar } from '@/features/profile/avatar';
import styles from '@/features/profile/directory.module.css';
import workspaceStyles from '@/components/workspace/workspace.module.css';
export const metadata:Metadata={title:'会員プロフィール'};
export default async function MembersPage({searchParams}:{searchParams:Promise<{q?:string;department?:string;year?:string;page?:string}>}) {
 const params=await searchParams;
 const q=typeof params.q==='string'?params.q.slice(0,100).trim():'';
 const department=departments.some(d=>d.id===params.department)?params.department!:'';
 const year=studyYears.some(([id])=>id===params.year)?params.year!:'';
 const page=Math.max(1,Math.min(10000,Number.parseInt(params.page??'1',10)||1));
 const href=(n:number)=>`/app/members?${new URLSearchParams({q,department,year,page:String(n)})}`;
 return <WorkspacePage path="/app/members">{async()=>{
  const auth=await currentMember();
  const result=auth.ok?await auth.client.rpc('member_directory',{keyword:q,department_filter:department,year_filter:year,page_number:page}).abortSignal(AbortSignal.timeout(10_000)):null;
  return <><header className={workspaceStyles.intro}><p className="eyebrow">OUR MEMBERS</p><h1>会員プロフィール</h1><p>学ぶ分野も、得意なことも、それぞれ。サークルで一緒に活動する仲間を知るページです。</p></header>
   <p>本人が会員内での共有に同意した情報だけを表示しています。掲載・非掲載は自由に選べます。<Link href="/app/me" prefetch={false}>自分のプロフィールを設定する</Link></p>
   <form className={styles.filters} action="/app/members" aria-label="プロフィールの絞り込み"><label>名前・大学<input type="search" name="q" defaultValue={q} maxLength={100}/></label><label>所属部門<select name="department" defaultValue={department}><option value="">すべて</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label>学年<select name="year" defaultValue={year}><option value="">すべて</option>{studyYears.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button className="button" type="submit">絞り込む</button><Link href="/app/members">条件をクリア</Link></form>
   {!result||result.error||!result.data?<StatePanel title="プロフィールを読み込めません"><p>時間をおいて再読み込みしてください。</p></StatePanel>:<><p>{result.data.total}人 · {page}ページ目（1ページ20人）</p>
    {!result.data.items.length&&<StatePanel title="表示するプロフィールはありません"><p>まだ掲載されていないか、絞り込み条件に一致していません。</p></StatePanel>}
    <div className={styles.grid}>{result.data.items.map(m=><article className={styles.member} aria-label={m.display_name} key={m.id}><MemberAvatar id={m.id} name={m.display_name} hasPhoto={m.has_photo}/><h2>{m.display_name}</h2><dl>{[['所属大学',m.university],['学部・研究科',m.faculty],['学科・専攻',m.academic_department],['学年',studyYears.find(([id])=>id===m.study_year)?.[1]],['所属部門',departments.filter(d=>m.departments.includes(d.id)).map(d=>d.name).join('・')]].map(([label,value])=>value?<div key={label}><dt>{label}</dt><dd>{value}</dd></div>:null)}</dl>{m.bio&&<p>{m.bio}</p>}</article>)}</div>
    <nav className={styles.pages} aria-label="会員プロフィールのページ">{page>1&&<Link href={href(page-1)} prefetch={false}>前のページ</Link>}{result.data.total>page*20&&<Link href={href(page+1)} prefetch={false}>次のページ</Link>}</nav></>}
  </>;
 }}</WorkspacePage>;
}
