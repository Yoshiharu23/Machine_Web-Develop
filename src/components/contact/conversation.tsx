"use client";
import { useEffect, useState, useCallback, type FormEvent } from "react";
import { contactCategories, contactLength } from "@/features/contact/validation";
import { notificationTarget } from "@/features/contact/notification-target";
import { useContactReceipts } from "./use-contact-receipts";
import styles from "./intake-form.module.css";

type Thread = { unread: number; id: string; category: keyof typeof contactCategories; status: string };
type Message = { id: string; sender: string; body: string; created_at: string };
const states: Record<string, string> = { unhandled: "未対応", in_progress: "対応中", completed: "完了" };
const errors: Record<string,string> = {
  invalid_email: "メールアドレスを確認してください。", test_email_only: "この検証では @example.test の架空アドレスを使ってください。",
  test_participant_only: "共有検証に登録したメールアドレスを使用してください。",
  invalid_code: "コードが違うか、有効期限が切れています。5回失敗した場合も再発行が必要です。",
  rate_limited: "送信回数の上限です。少し時間を置いて再度お試しください。",
  mail_failed: "確認メールを用意できませんでした。60秒以上待って再送してください。",
  unauthorized: "本人確認が必要です。", verify_again: "新規受付のため、もう一度メールを確認してください。",
  closed: "完了から30日を過ぎています。新しい問い合わせを作成してください。",
  invalid: "入力内容と3,000文字の上限を確認してください。", not_found: "問い合わせが見つかりません。",
  conflict: "送信内容が変更されています。画面を更新してやり直してください。",
};
async function callApi(endpoint: string, payload: Record<string,unknown>) {
  const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const result = await response.json();
  if (!response.ok) throw new Error(errors[result.error] ?? "処理に失敗しました。入力は残っています。再度お試しください。");
  return result;
}
export function ContactConversation({ mode = "local" }: { mode?: "local" | "staging" }) {
  const endpoint = mode === "local" ? "/api/contact/local" : "/api/contact/conversation";
  const api = useCallback((payload: Record<string,unknown>) => callApi(endpoint, payload), [endpoint]);
  const [email,setEmail] = useState(""); const [challenge,setChallenge] = useState("");
  const [verified,setVerified] = useState(false); const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState(""); const [failure,setFailure] = useState("");
  const [threads,setThreads] = useState<Thread[]>([]); const [thread,setThread] = useState<Thread | null>(null);
  const [readVersion,setReadVersion] = useState(0);
  const [messages,setMessages] = useState<Message[]>([]); const [body,setBody] = useState("");
  const [replyBody,setReplyBody] = useState(""); const [requestId,setRequestId] = useState(""); const [replyId,setReplyId] = useState("");
  useEffect(() => {
    let cancelled = false;
    api({ action: "list" }).then(async r => {
      if (cancelled) return;
      setVerified(true); setThreads(r.threads);
      const id = notificationTarget(window.location.hash);
      if (id) {
        try {
          const selected = await api({ action: "read", id });
          if (!cancelled) { setThread(selected.thread); setMessages(selected.messages); setReadVersion(v => v + 1); }
        } catch (e) { if (!cancelled) setFailure(e instanceof Error ? e.message : "問い合わせを開けませんでした。"); }
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [api]);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setFailure(""); setNotice("");
    try { await action(); } catch(e) { setFailure(e instanceof Error ? e.message : "処理に失敗しました。"); }
    finally { setBusy(false); }
  }
  const list = useCallback(async () => { const r = await api({ action: "list" }); setThreads(r.threads); }, [api]);
  const receiptFailed = useCallback(() => setFailure("既読状態を更新できませんでした。会話を更新して再試行してください。"), []);
  useContactReceipts(thread?.id, messages.filter(m => m.sender === "staff").map(m => m.id), api, list, receiptFailed, readVersion);
  async function read(id: string) { const r = await api({ action: "read", id }); setThread(r.thread); setMessages(r.messages); setReadVersion(v => v + 1); if (thread?.id !== id) { setReplyId(""); setReplyBody(""); } }
  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const code = new FormData(event.currentTarget).get("code");
    void run(async () => { await api({ action: "verify", challenge, code }); setThreads([]); setThread(null); setMessages([]); setVerified(true); setNotice("本人確認ができました。"); await list(); const id = notificationTarget(window.location.hash); if (id) await read(id); });
  }
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
    const id = requestId || crypto.randomUUID(); setRequestId(id);
    void run(async () => { const r = await api({ action: "create", ...data, request_id: id });
      setBody(""); setRequestId(""); await list(); await read(r.id); setNotice("お問い合わせを受け付けました。"); });
  }
  function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!thread) return;
    const id = replyId || crypto.randomUUID(); setReplyId(id);
    void run(async () => { await api({ action: "reply", id: thread.id, body: replyBody, request_id: id });
      setReplyId(""); setReplyBody(""); await read(thread.id); await list(); setNotice("追記を保存しました。"); });
  }
  return <section className={styles.panel} aria-labelledby="conversation-title">
    <h1 id="conversation-title">お問い合わせ</h1>
    <p>{mode === "local" ? "このMacだけの検証画面です。架空の情報を使ってください。確認メールはローカルのメール受信箱に届きます。" : "共有検証の参加者向け画面です。登録済みのメールアドレスで本人確認してください。相談内容には架空の情報を使ってください。"}</p>
    <p role="alert">{failure}</p><p role="status">{notice}</p>
    {!verified ? <>
      <form className={styles.form} onSubmit={event => { event.preventDefault(); void run(async () => {
        const r = await api({ action: "request_code", email }); setChallenge(r.challenge); setNotice("確認コードを送りました。有効期限は10分です。");
      }); }}>
        <label htmlFor="verify-email">メールアドレス</label>
        <input id="verify-email" type="email" required value={email} onChange={e => { setEmail(e.target.value); setChallenge(""); }} placeholder={mode === "local" ? "test@example.test" : undefined} autoComplete="email" />
        <button disabled={busy}>確認コードを{challenge ? "再送" : "送信"}</button>
        <small>再送は60秒後から。1時間に5回までです。</small>
      </form>
      {challenge && <form className={styles.form} onSubmit={verify}>
        <label htmlFor="verification-code">確認コード（6桁）</label>
        <input id="verification-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
        <button disabled={busy}>本人確認する</button>
      </form>}
    </> : <>
      <button disabled={busy} onClick={() => void run(async () => {
        await api({ action: "logout" }); setVerified(false); setChallenge(""); setThreads([]); setThread(null); setMessages([]); setBody(""); setReplyBody(""); setRequestId(""); setReplyId("");
      })}>問い合わせからログアウト</button>
      <h2>あなたの問い合わせ</h2>
      <button disabled={busy} onClick={() => void run(list)}>一覧を更新</button>
      {threads.length === 0 ? <p>まだ問い合わせはありません。</p> : <ul>{threads.map(t => <li key={t.id}>
        <button disabled={busy} onClick={() => void run(() => read(t.id))}>{contactCategories[t.category]}・{states[t.status]}・{t.id.slice(0,8)}{t.unread > 0 ? `・未読 ${t.unread}件` : ""}</button>
      </li>)}</ul>}
      {thread && <section aria-label="問い合わせの会話">
        <h2>{contactCategories[thread.category]}</h2><p>受付番号：{thread.id}</p><p>対応状況：{states[thread.status]}</p>
        <button disabled={busy} onClick={() => void run(() => read(thread.id))}>会話を更新</button>
        {messages.map(m => <article key={m.id}><h3>{m.sender === "requester" ? "あなた" : "担当者"}</h3>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.body}</p></article>)}
        <form className={styles.form} onSubmit={sendReply}>
          <label htmlFor="reply-body">追記</label><textarea id="reply-body" required rows={5} value={replyBody} onChange={e => { setReplyBody(e.target.value); setReplyId(""); }} />
          <small>{contactLength(replyBody)} / 3,000文字。完了後30日以内なら追記で再開できます。</small>
          <button disabled={busy || contactLength(replyBody) > 3000}>追記を送信</button>
        </form>
      </section>}
      <h2>新しい問い合わせ</h2>
      <form className={styles.form} onSubmit={create} onChange={() => setRequestId("")}>
        <label htmlFor="new-category">問い合わせ種別</label><select id="new-category" name="category" defaultValue="membership">
          {Object.entries(contactCategories).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label htmlFor="new-nickname">呼び名（任意）</label><input id="new-nickname" name="nickname" />
        <label htmlFor="new-body">本文</label><textarea id="new-body" name="body" required rows={6} value={body} onChange={e => setBody(e.target.value)} />
        <small>{contactLength(body)} / 3,000文字。添付ファイルなし。</small>
        <button disabled={busy || contactLength(body) > 3000}>問い合わせを送信</button>
      </form>
      <button disabled={busy} onClick={() => { setVerified(false); setChallenge(""); setThread(null); setMessages([]); }}>メールを再確認する</button>
    </>}
  </section>;
}
