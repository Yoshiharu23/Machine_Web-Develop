"use client";
import { useFormStatus } from "react-dom";
export function SubmitButton({ children }: { children: string }) {
  const { pending } = useFormStatus();
  return <button className="button" type="submit" disabled={pending}>{pending ? "保存しています…" : children}</button>;
}
