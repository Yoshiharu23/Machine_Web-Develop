import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../types/database.ts';
export async function cleanupProfilePhotos(client: SupabaseClient<Database>) {
 const queue=await client.from('profile_photo_cleanup').select('path').lte('eligible_at',new Date().toISOString()).order('eligible_at').limit(20);
 if (queue.error) throw new Error('Photo cleanup unavailable');
 let deleted=0;
 for (const {path} of queue.data) {
  const used=await client.from('member_directory_settings').select('member_id').eq('photo_path',path).limit(1);
  if (used.error || used.data.length) continue;
  const removed=await client.storage.from('member-photos').remove([path]);
  if (removed.error) continue;
  const done=await client.from('profile_photo_cleanup').delete().eq('path',path);
  if (!done.error) deleted++;
 }
 return deleted;
}
