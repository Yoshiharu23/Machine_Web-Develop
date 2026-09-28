"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function SubmitButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return <button className="button" disabled={pending} aria-disabled={pending}>{pending ? "処理中…" : children}</button>;
}
