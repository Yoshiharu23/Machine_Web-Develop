import { randomUUID } from 'node:crypto';
import { currentMember } from '@/lib/auth/member';
import { normalizePhoto,MAX_PHOTO_BYTES } from '@/features/profile/photo';
import { cleanupProfilePhotos } from '@/features/profile/photo-cleanup';
import { photoAdmin,profileOriginAllowed,profileReply,profileError } from '@/lib/profile/server';
export const runtime='nodejs';
async function mutate(request:Request,remove:boolean) {
 if(!profileOriginAllowed(request)) return profileReply({error:'不正なリクエストです。'},403);
 const auth=await currentMember(); if(!auth.ok) return profileReply({error:'アクセスできません。'},auth.status);
 // フォーム全体をバッファする前に実ストリーム長も制限する（Content-Length偽装を信頼しない）。
 let form:FormData;
 try {
  const reader=request.body?.getReader(); if(!reader) throw new Error();
  const chunks:Uint8Array[]=[]; let total=0;
  while(true) {const part=await reader.read();if(part.done)break;total+=part.value.length;if(total>MAX_PHOTO_BYTES+16384){await reader.cancel();return profileReply({error:'写真は5MB以内にしてください。'},413);}chunks.push(part.value);}
  form=await new Response(Buffer.concat(chunks),{headers:{'Content-Type':request.headers.get('content-type')??''}}).formData();
 } catch { return profileReply({error:'写真を読み込めません。'},400); }
 const raw=form.get('revision'); const revision=typeof raw==='string' && /^\d+$/.test(raw)?Number(raw):-1;
 if(!Number.isSafeInteger(revision)||revision<0) return profileReply({error:'入力が不正です。'},400);
 let image:Buffer|null=null;
 if(!remove) {
  const file=form.get('photo');
  if(!(file instanceof File)||file.size>MAX_PHOTO_BYTES) return profileReply({error:'JPEG・PNG・WebPの写真を5MB以内で選択してください。'},400);
  try { image=await normalizePhoto(Buffer.from(await file.arrayBuffer())); } catch { return profileReply({error:'写真を読み込めません。JPEG・PNG・WebPの静止画を選んでください。'},400); }
 }
 try {
  const admin=photoAdmin(), path=image?`${auth.member.id}/${randomUUID()}.webp`:null;
  if(path && image) {
   // 通信切断時の未参照ファイルも後で削除できるよう、先に回収対象として登録する。
   const queued=await admin.from('profile_photo_cleanup').insert({path,eligible_at:new Date(Date.now()+3600000).toISOString()});
   if(queued.error) return profileError();
   const uploaded=await admin.storage.from('member-photos').upload(path,image,{contentType:'image/webp',cacheControl:'0',upsert:false});
   if(uploaded.error) return profileError();
  }
  const saved=await auth.client.rpc('save_member_directory',{operation:'photo',expected_revision:revision,payload:{path}}).abortSignal(AbortSignal.timeout(10_000));
  if(saved.error) return profileError(saved.error.code);
  try { await cleanupProfilePhotos(admin); } catch { /* 保存結果と回収失敗を分ける。キューを保持する。 */ }
  return profileReply(saved.data);
 } catch { return profileError(); }
}
export async function POST(request:Request){return mutate(request,false);}
export async function DELETE(request:Request){return mutate(request,true);}
