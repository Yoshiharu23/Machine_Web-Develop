import {createClient} from '@supabase/supabase-js';
import {readSupabasePublicConfig} from '../src/lib/supabase/config.ts';
import type {Database} from '../src/types/database.ts';
import {cleanupProfilePhotos} from '../src/features/profile/photo-cleanup.ts';
// 接続先を明示した環境設定のみ使う。既定は件数確認、--applyで最大20件を回収する。
async function main(){
 const args=process.argv.slice(2);if(args.some(a=>a!=='--apply')||args.length>1)throw new Error('Invalid arguments');
 const {url}=readSupabasePublicConfig({url:process.env.NEXT_PUBLIC_SUPABASE_URL,publishableKey:process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,environment:process.env.NEXT_PUBLIC_APP_ENV,projectRef:process.env.NEXT_PUBLIC_SUPABASE_PROJECT_REF});
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!key)throw new Error('Missing server key');
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(u,i)=>fetch(u,{...i,signal:AbortSignal.timeout(10000)})}});
 const result=await client.from('profile_photo_cleanup').select('path',{count:'exact',head:true}).lte('eligible_at',new Date().toISOString());
 if(result.error)throw new Error('Queue unavailable');
 console.log(`Photo cleanup candidates: ${result.count ?? 0}`);
 if(args.includes('--apply'))console.log(`Photo objects deleted: ${await cleanupProfilePhotos(client)} (maximum 20 per run)`);
 else console.log('Dry run. Add --apply to delete unreferenced photo objects.');
}
main().catch(()=>{console.error('写真の回収に失敗しました。接続先・サーバー専用キー・Storageの状態を確認してください。');process.exitCode=1;});
