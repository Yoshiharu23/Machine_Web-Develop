import { currentMember } from '@/lib/auth/member';
import { photoAdmin,profileReply } from '@/lib/profile/server';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 if(!/^[a-f0-9-]{36}$/.test(id)) return profileReply({},404);
 const auth=await currentMember(); if(!auth.ok) return profileReply({},auth.status);
 try {
  const allowed=await auth.client.rpc('member_photo_path',{target:id}).abortSignal(AbortSignal.timeout(10_000));
  if(allowed.error) return profileReply({},503);
  if(!allowed.data) return profileReply({},404);
  const photo=await photoAdmin().storage.from('member-photos').download(allowed.data);
  if(photo.error||!photo.data) return profileReply({},404);
  // ダウンロード中の同意撤回・資格停止・写真差替えも反映する。
  const confirmed=await auth.client.rpc('member_photo_path',{target:id}).abortSignal(AbortSignal.timeout(10_000));
  if(confirmed.error) return profileReply({},503);
  if(confirmed.data!==allowed.data) return profileReply({},404);
  return new Response(photo.data,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 } catch { return profileReply({},503); }
}
