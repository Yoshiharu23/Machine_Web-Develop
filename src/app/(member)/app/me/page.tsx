import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/page";
import { UsernameForm } from "@/components/workspace/username-form";
import { ProfileForm } from "@/components/workspace/profile-form";
import { currentMember } from "@/lib/auth/member";
import { StatePanel } from "@/components/ui/state-panel";
import { emptyProfile, profileFields } from "@/features/profile/validation";
import { departments } from "@/features/departments/data";
import profileStyles from "@/components/workspace/profile-form.module.css";
import styles from "@/components/workspace/workspace.module.css";

export const metadata: Metadata = { title: "マイページ" };

export default function MyPage() {
  return <WorkspacePage path="/app/me">{async (workspace) => {
    const auth = await currentMember();
    const profile = auth.ok ? await auth.client.from("member_profiles").select(profileFields).eq("member_id", auth.member.id).abortSignal(AbortSignal.timeout(10_000)).maybeSingle() : null;
    return <>
    <header className={styles.intro}>
      <p className="eyebrow">MY PAGE</p>
      <h1>マイページ</h1>
      <p>サークルで使う名前や大学の情報を設定し、登録されている所属部門を確認できます。</p>
    </header>
    <UsernameForm initialName={workspace.displayName} />
    {!profile || profile.error ? <StatePanel title="基本情報を読み込めません"><p>時間をおいて再読み込みしてください。保存済みの内容は変更していません。</p></StatePanel> : <ProfileForm initial={profile.data ?? emptyProfile} />}
    <section className={profileStyles.card} aria-labelledby="my-departments-title"><h2 id="my-departments-title">所属部門</h2>
      {workspace.memberships.length ? <ul className={profileStyles.departments}>{departments.filter((d) => workspace.memberships.includes(d.id)).map((d) => <li key={d.id}>{d.name}</li>)}</ul> : <p>所属部門はまだ登録されていません。</p>}
      <p>登録済みの所属部門です。追加・変更を希望する場合は運用担当者へ依頼してください。資料・活動の閲覧権限に関わるため、この画面では変更できません。</p>
    </section>
  </>;
  }}</WorkspacePage>;
}
