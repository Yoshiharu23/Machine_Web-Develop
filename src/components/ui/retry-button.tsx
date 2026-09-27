"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

export function RetryButton({ retry }: { retry?: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <button className="button" disabled={pending} onClick={() => startTransition(() => retry ? retry() : router.refresh())}>
    {pending ? "再読み込み中…" : "再試行する"}
  </button>;
}
