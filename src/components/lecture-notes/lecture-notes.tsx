"use client";

import { useState } from "react";
import styles from "./lecture-notes.module.css";

function download(text: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function LectureNotes() {
  const [apiKey, setApiKey] = useState("");
  const [pdf, setPdf] = useState<File | null>(null);
  const [audio, setAudio] = useState<File | null>(null);
  const [transcript, setTranscript] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState<"transcribe" | "generate" | null>(null);
  const [error, setError] = useState("");

  async function loadTranscript(file: File | undefined) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".txt")) {
      setError("文字起こしテキストは.txt形式で選択してください。");
      return;
    }
    setError("");
    setTranscript(await file.text());
  }

  async function submit(operation: "transcribe" | "generate") {
    setError("");
    setBusy(operation);
    const form = new FormData();
    form.set("operation", operation);
    form.set("apiKey", apiKey);
    if (operation === "transcribe" && audio) form.set("audio", audio);
    if (operation === "generate" && pdf) {
      form.set("pdf", pdf);
      form.set("transcript", transcript);
    }
    try {
      const response = await fetch("/api/lecture-notes", { method: "POST", body: form });
      const result = await response.json() as { text?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "処理に失敗しました。");
      if (operation === "transcribe") setTranscript(result.text ?? "");
      else setNotes(result.text ?? "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "処理に失敗しました。");
    } finally {
      setBusy(null);
    }
  }

  return <div className={styles.layout}>
    <aside className={styles.sidebar}>
      <p className="eyebrow">GEMINI API</p>
      <label htmlFor="api-key">Gemini APIキー</label>
      <input id="api-key" type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="AIza..." autoComplete="off" />
      <p className={styles.apiKeyGuide}>APIキーは <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI StudioのAPIキー画面</a> から取得できます。Googleアカウントでログインし、「Create API key」を選択してください。</p>
      <p className={styles.hint}>キーは保存せず、この処理の間だけ使用します。</p>
    </aside>
    <div className={styles.content}>
      <section className={styles.card} aria-labelledby="source-title">
        <p className="eyebrow">01 · SOURCE</p>
        <h2 id="source-title">講義資料を準備</h2>
        <div className={styles.fields}>
          <label>講義レジュメ（PDF）<input type="file" accept="application/pdf,.pdf" onChange={(event) => setPdf(event.target.files?.[0] ?? null)} /></label>
          <label>音声ファイル（任意）<input type="file" accept="audio/*,video/mp4,.m4a,.mp3,.wav" onChange={(event) => setAudio(event.target.files?.[0] ?? null)} /></label>
          <label>文字起こしテキスト（任意）<input type="file" accept="text/plain,.txt" onChange={(event) => void loadTranscript(event.target.files?.[0])} /></label>
          <button className="button" type="button" disabled={!audio || !apiKey || busy !== null} onClick={() => submit("transcribe")}>{busy === "transcribe" ? "文字起こし中…" : "音声を文字起こし"}</button>
        </div>
      </section>
      <section className={styles.card} aria-labelledby="transcript-title">
        <p className="eyebrow">02 · TRANSCRIPT</p>
        <h2 id="transcript-title">文字起こしを確認・編集</h2>
        <textarea value={transcript} onChange={(event) => setTranscript(event.target.value)} rows={12} placeholder="音声からの文字起こし、または用意したtxtの内容を貼り付けてください。" />
        <div className={styles.actions}><button className="button" type="button" disabled={!transcript} onClick={() => download(transcript, "lecture-transcript.txt", "text/plain;charset=utf-8")}>文字起こしを.txtで保存</button></div>
      </section>
      <section className={styles.card} aria-labelledby="notes-title">
        <p className="eyebrow">03 · NOTES</p>
        <h2 id="notes-title">講義ノートを生成</h2>
        <p className={styles.hint}>PDFの構成と確認済みの文字起こしをもとに、Markdown形式で整理します。</p>
        <button className="button" type="button" disabled={!pdf || !transcript || !apiKey || busy !== null} onClick={() => submit("generate")}>{busy === "generate" ? "ノート生成中…" : "講義ノートを生成"}</button>
        {notes && <><textarea className={styles.notes} value={notes} onChange={(event) => setNotes(event.target.value)} rows={24} aria-label="生成された講義ノート" /><div className={styles.actions}><button className="button" type="button" onClick={() => download(notes, "lecture-notes.md", "text/markdown;charset=utf-8")}>Markdownをダウンロード</button></div></>}
      </section>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  </div>;
}
