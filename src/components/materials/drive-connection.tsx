"use client";

import { useState } from "react";
import styles from "./library.module.css";

type DriveFile = { id: string; name: string; mimeType: string; webViewLink: string | null; modifiedTime: string | null };

export function DriveConnection() {
  const [files, setFiles] = useState<DriveFile[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ foldersProcessed: number; fileCount: number } | null>(null);
  const [query, setQuery] = useState("");

  async function loadFiles(forceRefresh = false) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/google-drive/files${forceRefresh ? "?refresh=1" : ""}`, { method: "POST", cache: "no-store" });
      const value: unknown = await response.json();
      if (!response.ok || !value || typeof value !== "object" || typeof (value as { jobId?: unknown }).jobId !== "string") {
        throw new Error(response.status === 401 ? "先にGoogle Driveを接続してください。" : "共有ドライブの一覧取得を開始できませんでした。");
      }
      const jobId = (value as { jobId: string }).jobId;
      await pollJob(jobId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "共有ドライブの一覧を取得できませんでした。");
      setFiles(null);
    } finally {
      setLoading(false);
    }
  }

  async function pollJob(jobId: string) {
    for (;;) {
      const response = await fetch(`/api/google-drive/files?jobId=${encodeURIComponent(jobId)}`, { cache: "no-store" });
      const value: unknown = await response.json();
      if (!response.ok || !value || typeof value !== "object") throw new Error(response.status === 401 ? "Google Driveの接続が切れています。もう一度接続してください。" : "共有ドライブの取得状況を確認できませんでした。");
      const job = value as { status?: string; files?: DriveFile[]; foldersProcessed?: number; fileCount?: number; error?: string | null };
      setProgress({ foldersProcessed: job.foldersProcessed ?? 0, fileCount: job.fileCount ?? 0 });
      if (job.status === "completed") {
        setFiles(job.files ?? []);
        return;
      }
      if (job.status === "failed") throw new Error(job.error ?? "共有ドライブの一覧を取得できませんでした。");
      await new Promise((resolve) => window.setTimeout(resolve, 1500));
    }
  }

  return <section className={styles.driveConnection} aria-label="Google Drive接続">
    <h2>Google Drive接続（検証用）</h2>
    <p>共有ドライブのファイル一覧を確認します。資料の登録・本文取り込みはまだ行いません。</p>
    <div className={styles.actions}>
      <a className="button" href="/api/google-drive/connect">Google Driveに接続</a>
      <button className="button" type="button" onClick={() => loadFiles()} disabled={loading}>{loading ? "取得中…" : "取得済み資料を確認"}</button>
      <button className="button" type="button" onClick={() => loadFiles(true)} disabled={loading}>Driveを再同期</button>
    </div>
    {loading && progress && <p role="status">取得中：フォルダ {progress.foldersProcessed}件、ファイル {progress.fileCount}件を確認済み</p>}
    {error && <p role="alert">{error}</p>}
    {files && <p role="status">Google Driveの取得が完了しました（{files.length}件）。</p>}
    {files && <div className={styles.driveSearch} aria-label="取得済みDrive資料の検索">
      <label>資料名・種類で検索
        <input value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} placeholder="ファイル名やPDFなど" />
      </label>
      {query.trim() && <ul className={styles.results}>
        {files.filter((file) => `${file.name} ${file.mimeType}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).slice(0, 50).map((file) => (
          <li key={file.id} className={styles.driveResult}>
            <a className={styles.driveResultName} href={file.webViewLink ?? "#"} target="_blank" rel="noopener noreferrer" title={file.name}>{file.name}</a>
            <span className={styles.meta}>{file.mimeType}</span>
          </li>
        ))}
      </ul>}
    </div>}
  </section>;
}
