"use client";

import { useState } from "react";
import styles from "./library.module.css";

type DriveFile = { id: string; name: string; mimeType: string; webViewLink: string | null; modifiedTime: string | null };

export function DriveConnection() {
  const [files, setFiles] = useState<DriveFile[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadFiles() {
    setLoading(true);
    setError("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 60_000);
    try {
      const response = await fetch("/api/google-drive/files", { cache: "no-store", signal: controller.signal });
      const value: unknown = await response.json();
      if (!response.ok || !value || typeof value !== "object" || !Array.isArray((value as { files?: unknown }).files)) {
        throw new Error(response.status === 401 ? "先にGoogle Driveを接続してください。" : "共有ドライブの一覧を取得できませんでした。");
      }
      setFiles((value as { files: DriveFile[] }).files);
    } catch (cause) {
      setError(cause instanceof DOMException && cause.name === "AbortError"
        ? "共有ドライブの取得がタイムアウトしました。対象フォルダの範囲を確認してください。"
        : cause instanceof Error ? cause.message : "共有ドライブの一覧を取得できませんでした。");
      setFiles(null);
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  }

  return <section className={styles.driveConnection} aria-label="Google Drive接続">
    <h2>Google Drive接続（検証用）</h2>
    <p>共有ドライブのファイル一覧を確認します。資料の登録・本文取り込みはまだ行いません。</p>
    <div className={styles.actions}>
      <a className="button" href="/api/google-drive/connect">Google Driveに接続</a>
      <button className="button" type="button" onClick={loadFiles} disabled={loading}>{loading ? "取得中…" : "接続済みの一覧を取得"}</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {files && <div><p role="status">取得件数：{files.length}件</p>{files.length > 0 ? <ul>{files.map((file) => <li key={file.id}>{file.name} <span className={styles.meta}>({file.mimeType})</span></li>)}</ul> : <p>共有ドライブに対象ファイルはありません。</p>}</div>}
  </section>;
}
