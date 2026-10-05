"use client";
import Link from "next/link";
import { useEffect, useState, useCallback, type FormEvent } from "react";
import { contactCategories, contactLength } from "@/features/contact/validation";
import { notificationTarget } from "@/features/contact/notification-target";
import { useContactReceipts } from "./use-contact-receipts";
import styles from "./intake-form.module.css";
type Thread={assigned_to:string|null;assignee_name:string|null;assignee_active:boolean;unread:number;id:string;category:keyof typeof contactCategories;status:string;revision:number;nickname:string};
type Message={id:string;sender:string;body:string};
type Notification={id:string;kind:string;state:string;attempts:number};
const statuses:Record<string,string>={unhandled:"未対応",in_progress:"対応中",completed:"完了"};
class StaffApiError extends Error {
  code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}
async function api(payload:Record<string,unknown>){
  const r=await fetch("/api/contact/staff",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
  const data=await r.json();
  if(!r.ok)throw new StaffApiError(data.error,data.error==="forbidden"?"会員ログインと問い合わせ担当の許可が必要です。":data.error==="conflict"?"ほかの更新がありました。会話を更新して内容を確認してください。":data.error==="invalid_assignee"?"有効な問い合わせ担当者を選んでください。":data.error==="not_found"?"問い合わせが見つからないか、閲覧できません。":data.error==="closed"?"完了した案件です。再開可能な期間内なら状態を変更してください。":"保存結果を確認できません。入力を残したまま再試行できます。");
  return data;
}
export function ContactStaff({ mode = "local" }: { mode?: "local" | "staging" }){
  const [threads,setThreads]=useState<Thread[]>([]),[thread,setThread]=useState<Thread|null>(null),[messages,setMessages]=useState<Message[]>([]);
  const [body,setBody]=useState(""),[requestId,setRequestId]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [requestRevision,setRequestRevision]=useState<number|null>(null);
  const [assignees,setAssignees]=useState<{id:string;name:string}[]>([]);
  const [assignee,setAssignee]=useState("");
  const [readVersion,setReadVersion]=useState(0);
  const [notifications,setNotifications]=useState<Notification[]>([]);
  const list=useCallback(async()=>{const r=await api({action:"list"});setThreads(r.threads);setAssignees(r.assignees??[]);},[]);
  const receiptFailed=useCallback(()=>setError("既読状態を更新できませんでした。会話を更新して再試行してください。"),[]);
  useContactReceipts(thread?.id,messages.filter(m=>m.sender==="requester").map(m=>m.id),api,list,receiptFailed,readVersion);
  useEffect(()=>{
    let cancelled=false;
    api({action:"list"}).then(async r=>{
      if(cancelled)return;
      setThreads(r.threads);
      const id=notificationTarget(window.location.hash);
      if(id){const selected=await api({action:"read",id});if(!cancelled){setThread(selected.thread);setAssignee(selected.thread.assigned_to??"");setMessages(selected.messages);setNotifications(selected.notifications??[]);setReadVersion(v=>v+1);}}
    }).catch(e=>{if(!cancelled)setError(e.message);});
    return()=>{cancelled=true;};
  },[]);
  async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);setError("");setNotice("");try{await fn();}catch(e){setError(e instanceof Error?e.message:"処理に失敗しました。");}finally{setBusy(false);}}
  async function read(id:string){const r=await api({action:"read",id});setThread(r.thread);setAssignee(r.thread.assigned_to??"");setMessages(r.messages);setReadVersion(v=>v+1);setNotifications(r.notifications??[]);if(thread?.id!==id){setRequestId("");setRequestRevision(null);}}
  function send(event:FormEvent){event.preventDefault();if(!thread)return;const id=requestId||crypto.randomUUID();const revision=requestRevision??thread.revision;setRequestId(id);setRequestRevision(revision);
    void run(async()=>{
      try { await api({action:"reply",id:thread.id,revision,request_id:id,body}); }
      catch(e){if(e instanceof StaffApiError && e.code==="conflict"){setRequestId("");setRequestRevision(null);}throw e;}
      setBody("");setRequestId("");setRequestRevision(null);await read(thread.id);await list();setNotice("返信をサイトに保存しました。");
    });}
  return <section className={styles.panel} aria-labelledby="staff-title">
    <h1 id="staff-title">問い合わせ対応</h1><p>{mode === "local" ? "ローカル検証用の担当者画面です。返信はサイトに保存され、新着メールはローカル受信箱、Slack通知は模擬ログで検証します。" : "共有検証の担当者画面です。返信はサイトに保存され、通知は設定済みの配送処理で送られます。"}</p>
    <p><Link href="/login">会員ログイン</Link></p><p role="alert">{error}</p><p role="status">{notice}</p>
    <button disabled={busy} onClick={()=>void run(list)}>一覧を更新</button>
    <ul>{threads.map(t=><li key={t.id}><button disabled={busy} onClick={()=>void run(async()=>{setBody("");await read(t.id);})}>{contactCategories[t.category]}・{statuses[t.status]}・{t.id.slice(0,8)}・担当：{t.assignee_name??"未割当"}{t.assigned_to&&!t.assignee_active?"（要変更）":""}{t.unread>0?`・未読 ${t.unread}件`:""}</button></li>)}</ul>
    {thread&&<section aria-label="担当者の会話"><h2>{contactCategories[thread.category]}</h2><p>受付番号：{thread.id}</p><p>対応状況：{statuses[thread.status]}</p>
      <button disabled={busy} onClick={()=>void run(()=>read(thread.id))}>会話を更新</button>
      {messages.map(m=><article key={m.id}><h3>{m.sender==="staff"?"担当者":"相談者"}</h3><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{m.body}</p></article>)}
      <div className={styles.form}>
        <label htmlFor="contact-assignee">担当者</label>
        <select id="contact-assignee" value={assignee} disabled={busy} onChange={e=>setAssignee(e.target.value)}>
          <option value="">未割当</option>
          {thread.assigned_to&&!assignees.some(a=>a.id===thread.assigned_to)&&<option value={thread.assigned_to} disabled>{thread.assignee_name??"元担当者"}（要変更）</option>}
          {assignees.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <button disabled={busy||assignee===(thread.assigned_to??"")} onClick={()=>void run(async()=>{
          await api({action:"assign",id:thread.id,revision:thread.revision,request_id:crypto.randomUUID(),assigned_to:assignee||null});
          await read(thread.id);await list();setNotice("担当者を変更しました。");
        })}>担当者を変更</button>
      </div>
      <form className={styles.form} onSubmit={send}><label htmlFor="staff-body">担当者の返信</label><textarea id="staff-body" rows={6} required value={body} onChange={e=>{setBody(e.target.value);setRequestId("");setRequestRevision(null);}}/><small>{contactLength(body)} / 3,000文字</small><button disabled={busy||contactLength(body)>3000}>返信を保存</button></form>
      <h3>通知の状況</h3>
      <ul aria-label="通知の状況">{notifications.map(n=><li key={n.id}>
        {n.kind==="staff_reply"?"新着メール":"Slack通知"}：{({pending:"送信待ち",sent:"送信済み",failed:"送信失敗"} as Record<string,string>)[n.state]}（試行{n.attempts}回）
        {n.state==="failed"&&<button disabled={busy} onClick={()=>void run(async()=>{await api({action:"retry_notification",id:thread.id,event_id:n.id});await read(thread.id);setNotice("通知を再送待ちにしました。");})}>通知を再送待ちにする</button>}
      </li>)}</ul>
      <div className={styles.form}>{Object.entries(statuses).map(([status,label])=><button key={status} disabled={busy||thread.status===status} onClick={()=>void run(async()=>{
        await api({action:"status",id:thread.id,revision:thread.revision,request_id:crypto.randomUUID(),status});await read(thread.id);await list();setNotice("対応状況を更新しました。");
      })}>{label}にする</button>)}</div>
    </section>}
  </section>;
}
