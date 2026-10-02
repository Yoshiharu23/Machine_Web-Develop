import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/page";
import { UsernameForm } from "@/components/workspace/username-form";
import styles from "@/components/workspace/workspace.module.css";

export const metadata: Metadata = { title: "マイページ" };

export default function MyPage() {
  return <WorkspacePage path="/app/me">{(workspace) => <>
    <header className={styles.intro}>
      <p className="eyebrow">MY PAGE</p>
      <h1>マイページ</h1>
      <p>サークルで使う、あなたの名前を設定しましょう。</p>
    </header>
    <UsernameForm initialName={workspace.displayName} />
  </>}</WorkspacePage>;
}
