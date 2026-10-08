"use client";

import { FormEvent, useState } from "react";
import styles from "./library.module.css";

type DriveFile = { id: string; name: string; mimeType: string; webViewLink: string | null; modifiedTime: string | null };

export function DriveConnection() {
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
      const response = await fetch(`/api/google-drive/files?q=${encodeURIComponent(keyword)}`, { cache: "no-store" });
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
    </div>
    <form className={styles.driveSearch} onSubmit={searchFiles} aria-label="取得済みDrive資料の検索">
      <label>資料名・種類で検索
        <input value={query} onChange={(event) => setQuery(event.target.value)} maxLength={100} placeholder="ファイル名やPDFなど" />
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
