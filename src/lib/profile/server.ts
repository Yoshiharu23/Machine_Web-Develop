import 'server-only';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { getSupabasePublicConfig } from '@/lib/supabase/config';
import { callbackOrigin } from '@/lib/auth/validation';
export function photoAdmin() {
 const {url}=getSupabasePublicConfig();
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!key) throw new Error('Photo storage unavailable');
 return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10_000)})}});
}
export function profileOriginAllowed(request: Request) {
 try { return new URL(callbackOrigin(request.headers.get('origin'))).host===request.headers.get('host'); } catch { return false; }
}
export const profileReply=(data: unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export const profileError=(code?:string)=>profileReply({error:code==='40001'?'別の画面で更新されています。再読み込みして最新の設定を確認してください。':'保存できませんでした。時間をおいてお試しください。'},code==='40001'?409:code==='42501'?403:503);
