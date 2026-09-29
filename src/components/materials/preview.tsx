"use client";
import { useState } from "react";
import styles from "./library.module.css";

export function MaterialPreview({ id }: { id: string }) {
  const [src, setSrc] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function show() {
    setPending(true); setMessage("");
    try {
      const response = await fetch(`/api/materials/${id}/source?mode=preview`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) { setMessage("プレビューを利用できません。資料一覧で現在の公開状態をご確認ください。"); return; }
      setSrc(data.src);
    } catch { setMessage("プレビューを読み込めませんでした。時間をおいて再試行してください。"); }
    finally { setPending(false); }
  }
  return <section className={styles.preview} aria-label="PDFプレビュー">
    <h2>PDFプレビュー</h2><p>表示ボタンを押すと、Google Driveに接続します。</p>
    {src ? <button className="button" onClick={() => setSrc("")}>プレビューを閉じる</button> : <button className="button" disabled={pending} onClick={show}>{pending ? "確認中…" : "PDFプレビューを表示"}</button>}
    {message && <p role="alert">{message}</p>}
    {src && <iframe title="資料のPDFプレビュー" src={src} sandbox="allow-scripts allow-same-origin" referrerPolicy="no-referrer" />}
    <p>埋め込み不可・リンク切れ・権限不足などで表示されない場合は、下の「資料を別タブで開く」をお試しください。開けない場合は運用担当へご確認ください。</p>
  </section>;
}
