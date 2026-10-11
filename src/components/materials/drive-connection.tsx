"use client";

import { FormEvent, useState } from "react";
import styles from "./library.module.css";

type DriveFile = { id: string; name: string; mimeType: string; webViewLink: string | null; modifiedTime: string | null };
type FileType = "" | "pdf" | "presentation" | "document" | "spreadsheet";
type ApiError = { error?: unknown };

const fileTypeLabels: Record<Exclude<FileType, "">, string> = {
  pdf: "PDF",
  presentation: "PowerPoint・Googleスライド",
  document: "Word・Googleドキュメント",
  spreadsheet: "Excel・Googleスプレッドシート",
};

function isFileType(value: string): value is FileType {
  return value === "" || value in fileTypeLabels;
}

function formatMimeType(mimeType: string) {
  if (mimeType === "application/pdf") return "PDF";
  if (mimeType.includes("presentation")) return "PowerPoint / Googleスライド";
  if (mimeType.includes("word") || mimeType.includes("document")) return "Word / Googleドキュメント";
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel")) return "Excel / Googleスプレッドシート";
  return mimeType;
}

async function readJsonResponse(response: Response): Promise<unknown> {
  const body = await response.text();
  if (!body.trim()) return null;
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return null;
  }
}

export function DriveConnection() {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [query, setQuery] = useState("");
  const [fileType, setFileType] = useState<FileType>("");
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
      const initial: unknown = await readJsonResponse(started);
      if (!started.ok || !initial || typeof initial !== "object" || typeof (initial as { jobId?: unknown }).jobId !== "string") {
        const apiError = initial as ApiError | null;
        throw new Error(started.status === 401
          ? "先にGoogle Driveへ接続してください。"
          : typeof apiError?.error === "string" ? apiError.error : "資料の同期を開始できませんでした。");
      }
      const jobId = (initial as { jobId: string }).jobId;
      for (;;) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        const response = await fetch(`/api/google-drive/files?jobId=${encodeURIComponent(jobId)}`, { cache: "no-store" });
        const value: unknown = await readJsonResponse(response);
        if (!response.ok || !value || typeof value !== "object") {
          const apiError = value as ApiError | null;
          throw new Error(typeof apiError?.error === "string" ? apiError.error : "資料の同期状況を確認できませんでした。");
        }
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
      const value: unknown = await readJsonResponse(response);
      if (!response.ok || !value || typeof value !== "object" || !Array.isArray((value as { files?: unknown }).files)) {
        const apiError = value as ApiError | null;
        throw new Error(typeof apiError?.error === "string"
          ? apiError.error
          : response.status === 401 ? "先にGoogle Driveへ接続してください。" : "取得済み資料を検索できませんでした。");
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
    <div className={styles.driveHeader}>
      <div>
        <p className={styles.sectionEyebrow}>資料検索</p>
        <h2>Google Drive資料検索</h2>
        <p className={styles.driveDescription}>同期済みの資料を、ファイル名や形式から検索できます。</p>
      </div>
      <div className={styles.actions}>
        <a className="button" href="/api/google-drive/connect">Google Driveに接続</a>
        <button className="button buttonSecondary" type="button" onClick={syncFiles} disabled={syncing}>
          {syncing ? "同期中…" : "資料を再同期"}
        </button>
      </div>
    </div>
    {syncStatus && <p className={styles.syncStatus} role="status">{syncStatus}</p>}
    <form className={styles.driveSearch} onSubmit={searchFiles} aria-label="取得済みDrive資料の検索">
      <label className={styles.searchKeyword}>キーワード
        <input value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} placeholder="ファイル名やPDFなど" />
      </label>
      <label>ファイル形式
        <select value={fileType} onChange={(event) => { if (isFileType(event.target.value)) setFileType(event.target.value); }}>
          <option value="">すべて</option>
          {Object.entries(fileTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <div className={styles.searchActions}>
        <button className="button" type="submit" disabled={loading}>{loading ? "検索中…" : "検索する"}</button>
        {(query || fileType) && <button className="button buttonGhost" type="button" onClick={() => { setQuery(""); setFileType(""); setFiles([]); setSearched(false); setError(""); }}>条件をクリア</button>}
      </div>
    </form>
    {error && <p role="alert">{error}</p>}
    {searched && !loading && !error && <div className={styles.resultSummary} role="status"><strong>{files.length}件</strong><span>該当資料</span></div>}
    {searched && !loading && !error && files.length > 0 && <ul className={styles.driveResults}>
      {files.map((file) => <li key={file.id} className={styles.driveResult}>
        <div className={styles.driveResultBody}>
          <span className={styles.fileIcon} aria-hidden="true">↗</span>
          <div className={styles.driveResultContent}>
            {file.webViewLink ? <a className={styles.driveResultName} href={file.webViewLink} target="_blank" rel="noopener noreferrer" title={file.name}>{file.name}</a> : <span className={styles.driveResultName}>{file.name}</span>}
            <span className={styles.meta}>{formatMimeType(file.mimeType)}</span>
          </div>
        </div>
      </li>)}
    </ul>}
    {searched && !loading && !error && files.length === 0 && <p>該当する資料はありません。</p>}
  </section>;
}
