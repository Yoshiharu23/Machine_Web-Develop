import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/page";
import { managedDepartments } from "@/features/workspace/permissions";
import { ActivityForm, EventMessage } from "@/features/events/components";
export const metadata: Metadata = { title: "活動を登録" };
export default async function NewActivity({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return <WorkspacePage path="/app/manage" allow={(w) => managedDepartments(w).length > 0}>{(workspace) => <><h1>活動を登録</h1><EventMessage code={message} /><ActivityForm workspace={workspace} /></>}</WorkspacePage>;
}
