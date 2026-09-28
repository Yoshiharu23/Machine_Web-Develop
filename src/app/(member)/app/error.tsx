"use client";
import { WorkspaceUnavailable } from "@/components/workspace/fallback";
export default function MemberError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <WorkspaceUnavailable retry={retry} />;
}
