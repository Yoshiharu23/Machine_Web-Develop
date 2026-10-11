'use client';
import { useState, useRef, useEffect, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { shareOptions, type DirectorySettings, type ShareField } from './directory';
import { MemberAvatar } from './avatar';
import styles from './directory.module.css';
export function DirectoryForm({initial,name}:{initial:DirectorySettings;name:string}) {
 const [value,setValue]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(''),[confirmed,setConfirmed]=useState(false);
 const notice=useRef<HTMLParagraphElement>(null),file=useRef<HTMLInputElement>(null); const router=useRouter();
 useEffect(()=>{if(error)notice.current?.focus();},[error]);
 const dirty=value.listed!==initial.listed||value.bio!==initial.bio||value.shared_fields.join(',')!==initial.shared_fields.join(',');
 function changeField(field:ShareField,checked:boolean) {setValue({...value,shared_fields:checked?[...value.shared_fields,field]:value.shared_fields.filter(f=>f!==field)});setSuccess('');}
 async function send(url:string,method:string,body:FormData|object,message:string) {
  if(busy)return;setBusy(true);setError('');setSuccess('');
  try {
   const multipart=body instanceof FormData;
   const result=await fetch(url,{method,headers:multipart?{}:{'Content-Type':'application/json'},body:multipart?body:JSON.stringify(body),signal:AbortSignal.timeout(30_000)});
   const data=await result.json();
   if(!result.ok){setError(result.status===401?'ログインの有効期限が切れました。再度ログインしてください。':data.error||'保存できませんでした。');return;}
   setValue(data);setSuccess(message);setConfirmed(false);if(file.current)file.current.value='';router.refresh();
  } catch {setError('保存結果を確認できません。入力は保持しています。再読み込みで保存状態を確認してください。');}
  finally{setBusy(false);}
 }
 const payload=()=>({revision:value.revision,listed:value.listed,shared_fields:value.shared_fields,bio:value.bio});
 async function save(e:FormEvent){e.preventDefault();await send('/api/me/directory','PATCH',payload(),'会員内の共有設定を保存しました。');}
 function photo(remove:boolean){const body=new FormData();body.set('revision',String(value.revision));const chosen=file.current?.files?.[0];if(!remove&&!chosen){setError('写真を選択してください。');return;}if(chosen)body.set('photo',chosen);void send('/api/me/photo',remove?'DELETE':'POST',body,remove?'写真を削除しました。':'写真を保存しました。共有するには「写真」の項目を選び、共有設定を保存してください。');}
 return <section className={styles.editor} aria-labelledby="sharing-title">
  <h2 id="sharing-title">会員内プロフィール</h2>
  <p>掲載は任意です。掲載するとユーザーネームと、下で選んだ項目だけをログイン中の有効な会員に表示します。公開サイトには掲載しません。</p>
  <form onSubmit={save} aria-label="会員内の共有設定" aria-busy={busy}>
   <fieldset disabled={busy}><legend>掲載と共有への同意</legend>
    <label className={styles.check}><input type="checkbox" checked={value.listed} onChange={e=>{setValue({...value,listed:e.target.checked});setSuccess('');}}/>会員一覧への掲載に同意する</label>
    <p>同意を外して保存すると、一覧と写真の共有が止まります。非共有の項目は検索にも使いません。</p>
    <div className={styles.checks}>{shareOptions.map(([key,label])=><label className={styles.check} key={key}><input type="checkbox" checked={value.shared_fields.includes(key)} onChange={e=>changeField(key,e.target.checked)}/>{label}を共有する</label>)}</div>
    <label className={styles.bio}>自己紹介（任意・500文字まで）<textarea name="bio" maxLength={500} rows={5} value={value.bio} onChange={e=>{setValue({...value,bio:e.target.value});setSuccess('');}} placeholder="興味のあることや、サークルで取り組みたいことなど"/></label>
    <p>大学・学籍情報は上の「基本情報」で編集できます。所属部門は登録済みの情報を使い、変更は運用担当者へ依頼してください。</p>
    <button className="button" type="submit">共有設定を保存</button>
   </fieldset>
  </form>
  <section aria-labelledby="photo-title" className={styles.photoEditor}><h3 id="photo-title">プロフィール写真（任意）</h3>
   <MemberAvatar key={`${value.photo_path}:${value.revision}`} id={value.member_id} name={name} hasPhoto={Boolean(value.photo_path)} version={value.revision}/>
   <p>顔写真は必須ではありません。本人が使用を許可できる画像を選んでください。写真なし・読込エラー時は名前の頭文字を表示します。JPEG・PNG・WebPの静止画、5MB以内。正方形に切り取り、位置情報などの付加情報を除去して保存します。</p>
   <label>写真を選択<input ref={file} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}/></label>
   <div className={styles.actions}><button type="button" className="button" disabled={busy||dirty} onClick={()=>photo(false)}>写真を保存</button><button type="button" disabled={busy||dirty||!value.photo_path} onClick={()=>photo(true)}>写真を削除</button></div>
   {dirty&&<p>写真を変更する前に、編集中の共有設定を保存してください。</p>}
  </section>
  <details className={styles.erase}><summary>プロフィールを削除する</summary><p>大学・学籍情報、自己紹介、写真、共有設定を削除します。ユーザーネーム、所属部門、アカウント、出席履歴は残ります。操作履歴に個人情報の本文や写真は残しません。保存領域の写真削除に失敗した場合も表示は直ちに止まり、運用者が再実行できます。</p>
   <label className={styles.check}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>削除する内容を確認しました</label>
   <button type="button" disabled={busy||!confirmed} onClick={()=>void send('/api/me/directory','DELETE',payload(),'プロフィールを削除し、会員内の掲載を取り下げました。')}>プロフィールを削除</button>
  </details>
  {error&&<p className={styles.error} role="alert" ref={notice} tabIndex={-1}>{error} <button type="button" onClick={()=>window.location.reload()}>最新の設定を確認</button></p>}
  {success&&<p className={styles.success} role="status">{success}</p>}
  <p><Link href="/app/members" prefetch={false}>会員一覧を見る</Link></p>
 </section>;
}
