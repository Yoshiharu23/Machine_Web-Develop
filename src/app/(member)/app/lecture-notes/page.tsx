import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/page";
import { LectureNotes } from "@/components/lecture-notes/lecture-notes";

export const metadata: Metadata = { title: "講義ノート自動作成" };

export default function LectureNotesPage() {
  return <WorkspacePage path="/app/lecture-notes">{() => <>
    <header className="intro"><p className="eyebrow">LECTURE NOTES</p><h1>講義ノート自動作成</h1><p>レジュメと講義の音声・文字起こしから、確認しやすいMarkdownノートを作成します。</p></header>
    <LectureNotes />
  </>}</WorkspacePage>;
}
