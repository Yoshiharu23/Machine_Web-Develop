import { currentMember } from '@/lib/auth/member';
import { parseDirectory } from '@/features/profile/directory';
import { profileOriginAllowed,profileReply,profileError,photoAdmin } from '@/lib/profile/server';
import { cleanupProfilePhotos } from '@/features/profile/photo-cleanup';
async function mutate(request:Request,erase:boolean) {
 if(!profileOriginAllowed(request)) return profileReply({error:'不正なリクエストです。'},403);
 const auth=await currentMember(); if(!auth.ok) return profileReply({error:'アクセスできません。'},auth.status);
 let body; try { body=await request.json(); } catch { return profileReply({error:'入力が不正です。'},400); }
 const parsed=parseDirectory(body);
 if(!parsed) return profileReply({error:'入力を確認してください。自己紹介は500文字までです。'},400);
 const {revision,...payload}=parsed;
 try {
  const result=await auth.client.rpc('save_member_directory',{operation:erase?'erase':'save',expected_revision:revision,payload:erase?{}:payload}).abortSignal(AbortSignal.timeout(10_000));
  if(result.error) return profileError(result.error.code);
  if(erase) { try { await cleanupProfilePhotos(photoAdmin()); } catch { /* 非表示はDBで完了。Storage削除はキューから再試行する。 */ } }
  return profileReply(result.data);
 } catch { return profileError(); }
}
export async function PATCH(request:Request) { return mutate(request,false); }
export async function DELETE(request:Request) { return mutate(request,true); }
