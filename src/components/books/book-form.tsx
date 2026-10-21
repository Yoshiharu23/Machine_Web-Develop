"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { departments } from "@/features/departments/data";
import styles from "./book-library.module.css";

export function BookForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [summary, setSummary] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/books", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, author, summary, department_id: departmentId }), signal: AbortSignal.timeout(10_000) });
      if (!response.ok) { const data = await response.json() as { error?: string }; setError(data.error || "書籍を追加できませんでした。"); return; }
      router.push("/app/books");
      router.refresh();
    } catch { setError("保存結果を確認できませんでした。通信環境を確認してもう一度お試しください。"); }
    finally { setBusy(false); }
  }

  return <div className={styles.library}>
    <p className="eyebrow">ADD BOOK</p><h1>書籍を追加</h1><p>サークルで持っている書籍を登録します。</p>
    <form className={styles.form} onSubmit={submit} aria-busy={busy}>
      <label>書名<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} required /></label>
      <label>著者名（任意）<input value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={200} /></label>
      <label>該当部門<select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)}><option value="">全部門共通</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></label>
      <label>概要（任意）<textarea value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={5000} rows={7} /></label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}><button className="button" type="submit" disabled={busy}>{busy ? "追加中…" : "書籍を追加"}</button><button type="button" onClick={() => router.back()} disabled={busy}>キャンセル</button></div>
    </form>
  </div>;
}
