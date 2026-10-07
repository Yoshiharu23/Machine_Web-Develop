"use client";
import { useRef, useState, type FormEvent } from "react";
import styles from "./form.module.css";
export function SlackContactForm({ local = false }: { local?: boolean }) {
  const [nickname, setNickname] = useState(""), [body, setBody] = useState(""), [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ code: string; inviteUrl: string } | null>(null);
  const command = useRef<{ nonce: string; value: string } | null>(null);
  const [copied, setCopied] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return;
    if (!body.trim() || Array.from(body).length > 3000 || Array.from(nickname).length > 80 || !consent) { setError("相談内容とSlackでのやり取りへの同意を確認してください。"); return; }
    const form = new FormData(e.currentTarget), value = JSON.stringify({ nickname, body, consent, website: form.get("website") });
    if (command.current?.value !== value) command.current = { nonce: crypto.randomUUID(), value };
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/contact/slack", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...JSON.parse(value), request_id: command.current.nonce }), signal: AbortSignal.timeout(10000) });
      const data = await r.json();
      if (!r.ok) { setError(r.status === 429 ? "受付が混み合っています。10分ほど待ってお試しください。" : "受付を確認できませんでした。内容を変えずにもう一度お試しください。"); return; }
      if (!/^[a-f0-9]{24}$/.test(data.code) || typeof data.inviteUrl !== "string" || !data.inviteUrl.startsWith("https://join.slack.com/")) throw new Error();
      setReceipt(data); setBody(""); setNickname(""); command.current = null;
    } catch { setError("通信を確認できませんでした。内容を変えずにもう一度お試しください。"); }
    finally { setBusy(false); }
  }
  return <section className={styles.panel} aria-labelledby="slack-contact-title">
    <p className={styles.eyebrow}>質問・入会相談・その他のご相談</p>
    <h1 id="slack-contact-title">お問い合わせ</h1>
    {local && <p className={styles.testNote}>動作確認用の画面です。架空の内容を入力してください。実際のSlackへの送信は行いません。</p>}
    {receipt ? <div role="status" className={styles.receipt}>
      <h2>Slackで相談を始めましょう</h2>
      <p>受付コードは24時間有効です。この画面を閉じる前に、下の文字列をコピーしてください。</p>
      <label htmlFor="slack-command">Slackに入力する文字列</label>
      <input id="slack-command" readOnly value={`/soudan ${receipt.code}`} onFocus={e => e.currentTarget.select()} />
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(`/soudan ${receipt.code}`); setCopied(true); } catch { setError("文字列を選択してコピーしてください。"); } }}>{copied ? "コピーしました" : "コピーする"}</button>
      <ol><li>招待リンクからSlackに参加します。すでに参加済みの方は、そのワークスペースを開きます。</li><li>Slackのメッセージ入力欄にコピーした文字列を貼り付けて送信します。コマンドは他のメンバーへの通常投稿にはなりません。</li><li>あなたと担当者用の非公開チャンネルが作られます。そのチャンネルでお話しください。</li></ol>
      <a className={styles.primary} href={receipt.inviteUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Slackに参加する ↗</a>
      <p>受付コードは他の人に共有しないでください。相談内容を共通チャンネルへ投稿する必要はありません。</p>
    </div> : <>
      <p>サークルに入っていない方も利用できます。気になることを自由にお書きください。送信後はSlackの専用チャンネルで担当者とお話しいただけます。</p>
      <form onSubmit={submit} className={styles.form}>
        <label htmlFor="slack-nickname">呼び名（任意）</label><input id="slack-nickname" value={nickname} onChange={e => setNickname(e.target.value)} autoComplete="nickname" maxLength={80} disabled={busy} />
        <label htmlFor="slack-body">相談内容</label><textarea id="slack-body" value={body} onChange={e => setBody(e.target.value)} required rows={7} disabled={busy} aria-describedby="slack-body-help" />
        <small id="slack-body-help">{Array.from(body).length.toLocaleString("ja-JP")} / 3,000文字。パスワードなどの秘密情報は書かないでください。</small>
        <div className={styles.trap} aria-hidden="true"><label htmlFor="slack-website">ウェブサイト</label><input id="slack-website" name="website" tabIndex={-1} autoComplete="off" /></div>
        <label className={styles.consent}><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} required disabled={busy} /><span>Slackに参加し、相談内容を担当者と共有することに同意する</span></label>
        <p className={styles.note}>サイトからメールは送りません。Slackの利用にはアカウントが必要です。Slackへの登録・ログイン時には、Slack側の確認手続きがあります。</p>
        <button className={styles.primary} disabled={busy} type="submit">{busy ? "受付中…" : "送信してSlackへ進む"}</button>
      </form>
    </>}
    {error && <p role="alert" className={styles.error}>{error}</p>}
  </section>;
}
