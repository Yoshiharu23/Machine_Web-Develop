"use client";

import { FormEvent, useState } from "react";
import styles from "./library.module.css";

type DriveFile = { id: string; name: string; mimeType: string; webViewLink: string | null; modifiedTime: string | null };

export function DriveConnection() {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [query, setQuery] = useState("");
  const [fileType, setFileType] = useState("");
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState("");

  async function syncFiles() {
    setSyncing(true);
    setSyncStatus("資料を同期しています…");
    setError("");
    try {
      const started = await fetch("/api/google-drive/files?refresh=1", { method: "POST", cache: "no-store" });
      const initial: unknown = await started.json();
      if (!started.ok || !initial || typeof initial !== "object" || typeof (initial as { jobId?: unknown }).jobId !== "string") {
        throw new Error(started.status === 401 ? "先にGoogle Driveへ接続してください。" : "資料の同期を開始できませんでした。");
      }
      const jobId = (initial as { jobId: string }).jobId;
      for (;;) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const response = await fetch(`/api/google-drive/files?jobId=${encodeURIComponent(jobId)}`, { cache: "no-store" });
        const value: unknown = await response.json();
        if (!response.ok || !value || typeof value !== "object") throw new Error("資料の同期状況を確認できませんでした。");
        const job = value as { status?: unknown; fileCount?: unknown; error?: unknown };
        if (job.status === "failed") throw new Error(typeof job.error === "string" ? job.error : "資料の同期に失敗しました。");
        if (job.status === "completed") {
          setSyncStatus(`資料の同期が完了しました（${typeof job.fileCount === "number" ? job.fileCount : 0}件）。`);
          break;
        }
        setSyncStatus(`資料を同期しています…${typeof job.fileCount === "number" ? `（${job.fileCount}件取得）` : ""}`);
      }
    } catch (cause) {
      setSyncStatus("");
      setError(cause instanceof Error ? cause.message : "資料の同期に失敗しました。");
    } finally {
      setSyncing(false);
    }
  }

  async function searchFiles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const keyword = query.trim();
    if (!keyword) {
      setFiles([]);
      setSearched(false);
      setError("");
      return;
    }
    setLoading(true);
    setSearched(true);
    setError("");
    try {
      const params = new URLSearchParams({ q: keyword });
      if (fileType) params.set("type", fileType);
      const response = await fetch(`/api/google-drive/files?${params}`, { cache: "no-store" });
      const value: unknown = await response.json();
      if (!response.ok || !value || typeof value !== "object" || !Array.isArray((value as { files?: unknown }).files)) {
        throw new Error(response.status === 401 ? "先にGoogle Driveへ接続してください。" : "取得済み資料を検索できませんでした。");
      }
      setFiles((value as { files: DriveFile[] }).files);
    } catch (cause) {
      setFiles([]);
      setError(cause instanceof Error ? cause.message : "取得済み資料を検索できませんでした。");
    } finally {
      setLoading(false);
    }
  }

  return <section className={styles.driveConnection} aria-label="Google Drive資料検索">
    <h2>Google Drive資料検索</h2>
    <p>取り込み済みの資料を検索します。検索時にGoogle Drive全体を取得しません。</p>
    <div className={styles.actions}>
      <a className="button" href="/api/google-drive/connect">Google Driveに接続</a>
      <button className="button" type="button" onClick={syncFiles} disabled={syncing}>資料を再同期</button>
    </div>
    {syncStatus && <p role="status">{syncStatus}</p>}
    <form className={styles.driveSearch} onSubmit={searchFiles} aria-label="取得済みDrive資料の検索">
      <label>資料名・種類で検索
        <input value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} placeholder="ファイル名やPDFなど" />
      </label>
      <label>ファイル形式
        <select value={fileType} onChange={(event) => setFileType(event.target.value)}>
          <option value="">すべて</option>
          <option value="pdf">PDF</option>
          <option value="presentation">PowerPoint・Googleスライド</option>
          <option value="document">Word・Googleドキュメント</option>
          <option value="spreadsheet">Excel・Googleスプレッドシート</option>
        </select>
      </label>
      <button className="button" type="submit" disabled={loading}>{loading ? "検索中…" : "検索する"}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {searched && !loading && !error && <p role="status">該当資料：{files.length}件</p>}
    {searched && !loading && !error && files.length > 0 && <ul className={styles.driveResults}>
      {files.map((file) => <li key={file.id} className={styles.driveResult}>
        {file.webViewLink ? <a className={styles.driveResultName} href={file.webViewLink} target="_blank" rel="noopener noreferrer" title={file.name}>{file.name}</a> : <span className={styles.driveResultName}>{file.name}</span>}
        <span className={styles.meta}>{file.mimeType}</span>
      </li>)}
    </ul>}
    {searched && !loading && !error && files.length === 0 && <p>該当する資料はありません。</p>}
  </section>;
}
