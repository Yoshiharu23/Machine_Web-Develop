import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {test} from 'node:test';
import sharp from 'sharp';
import {localClients} from '../../scripts/lib/local-supabase.ts';
import {readFixturePassword} from '../../scripts/lib/fixtures.ts';
import {emptyProfile} from '../../src/features/profile/validation.ts';
import {cleanupProfilePhotos} from '../../src/features/profile/photo-cleanup.ts';

test('会員内プロフィール：項目別の同意・検索漏洩防止・写真・撤回・資格回収・監査・削除',async()=>{
 const {admin,publicClient}=localClients();
 async function login(email:string){const client=publicClient(),r=await client.auth.signInWithPassword({email,password:readFixturePassword()});assert.equal(r.error,null);return{client,id:r.data.user!.id};}
 const owner=await login('member@example.test'),viewer=await login('multi@example.test');
 const original=await admin.from('member_profiles').select('*').eq('member_id',owner.id).maybeSingle();
 const settings=await admin.from('member_directory_settings').select('*').eq('member_id',owner.id).maybeSingle();
 const path=`${owner.id}/${randomUUID()}.webp`;let rev=0;
 async function save(listed:boolean,fields:string[]){const r=await owner.client.rpc('save_member_directory',{operation:'save',expected_revision:rev,payload:{listed,shared_fields:fields,bio:'機械学習が好きです'}});assert.equal(r.error,null);rev=r.data!.revision;return r.data!;}
 try {
  await admin.from('member_directory_settings').delete().eq('member_id',owner.id);
  assert.equal((await owner.client.from('member_profiles').upsert({member_id:owner.id,...emptyProfile,university:'非共有大学',faculty:'秘密学部',study_year:'b3'})).error,null);
  assert.equal((await publicClient().rpc('member_directory',{})).error?.code,'42501');
  assert.equal((await owner.client.from('member_directory_settings').upsert({member_id:owner.id,listed:true})).error?.code,'42501');
  assert.equal((await viewer.client.from('member_profiles').select('*').eq('member_id',owner.id)).data?.length,0);
  await save(true,['bio']);
  let result=await viewer.client.rpc('member_directory',{});assert.equal(result.error,null);
  let item=result.data!.items.find(m=>m.id===owner.id)!;assert.ok(item);assert.equal(item.university,null);assert.equal(item.faculty,null);assert.equal(item.study_year,null);assert.deepEqual(item.departments,[]);assert.equal(item.bio,'機械学習が好きです');
  assert.equal((await viewer.client.rpc('member_directory',{keyword:'非共有大学'})).data?.total,0);
  assert.equal((await viewer.client.rpc('member_directory',{department_filter:'finance',year_filter:'b3'})).data?.items.some(m=>m.id===owner.id),false);
  assert.equal((await owner.client.rpc('save_member_directory',{operation:'save',expected_revision:0,payload:{listed:true,shared_fields:['faculty'],bio:''}})).error?.code,'40001');
  assert.equal((await owner.client.rpc('save_member_directory',{operation:'save',expected_revision:rev,payload:{listed:true,shared_fields:['email'],bio:''}})).error?.code,'22023');
  await save(true,['university','study_year','departments','photo']);
  result=await viewer.client.rpc('member_directory',{keyword:'非共有大学',department_filter:'finance',year_filter:'b3'});assert.equal(result.data?.total,1);
  item=result.data!.items[0];assert.equal(item.faculty,null);assert.equal(item.bio,null);assert.ok(item.departments.includes('finance'));
  const photo=await sharp({create:{width:10,height:10,channels:3,background:'green'}}).webp().toBuffer();
  assert.ok((await owner.client.storage.from('member-photos').upload(path,photo,{contentType:'image/webp'})).error);
  assert.equal((await admin.from('profile_photo_cleanup').insert({path,eligible_at:new Date(Date.now()+3600000).toISOString()})).error,null);
  assert.equal((await admin.storage.from('member-photos').upload(path,photo,{contentType:'image/webp'})).error,null);
  const attached=await owner.client.rpc('save_member_directory',{operation:'photo',expected_revision:rev,payload:{path}});assert.equal(attached.error,null);rev=attached.data!.revision;
  assert.equal((await viewer.client.rpc('member_photo_path',{target:owner.id})).data,path);
  assert.ok((await viewer.client.storage.from('member-photos').download(path)).error);
  assert.ok((await viewer.client.storage.from('member-photos').createSignedUrl(path,3600)).error);
  assert.equal((await viewer.client.rpc('save_member_directory',{operation:'photo',expected_revision:0,payload:{path}})).error?.code,'22023');
  await save(false,[]);
  assert.equal((await viewer.client.rpc('member_photo_path',{target:owner.id})).data,null);
  assert.equal((await owner.client.rpc('member_photo_path',{target:owner.id})).data,path);
  assert.equal((await viewer.client.rpc('member_directory',{})).data?.items.some(m=>m.id===owner.id),false);
  await save(true,['photo']);
  await admin.from('members').update({status:'withdrawn'}).eq('id',owner.id);
  assert.equal((await viewer.client.rpc('member_photo_path',{target:owner.id})).data,null);
  assert.equal((await owner.client.rpc('member_directory',{})).error?.code,'42501');
  await admin.from('members').update({status:'active'}).eq('id',owner.id);
  const restored=await owner.client.from('member_directory_settings').select('*').single();assert.equal(restored.data!.listed,false);assert.deepEqual(restored.data!.shared_fields,[]);rev=restored.data!.revision;
  const erased=await owner.client.rpc('save_member_directory',{operation:'erase',expected_revision:rev});assert.equal(erased.error,null);
  assert.equal((await owner.client.from('member_profiles').select('*')).data?.length,0);assert.equal(erased.data!.bio,'');assert.equal(erased.data!.photo_path,null);
  assert.ok(await cleanupProfilePhotos(admin)>=1);assert.ok((await admin.storage.from('member-photos').download(path)).error);
  const audit=await owner.client.from('profile_audit').select('*');assert.equal(audit.error,null);assert.ok(audit.data!.length>0);assert.equal(JSON.stringify(audit.data).includes('秘密学部'),false);assert.equal(JSON.stringify(audit.data).includes('機械学習が好き'),false);
  assert.deepEqual((await viewer.client.from('profile_audit').select('*').eq('member_id',owner.id)).data,[]);
  assert.equal((await owner.client.from('profile_audit').delete().eq('member_id',owner.id)).error?.code,'42501');
 } finally {
  await admin.from('members').update({status:'active'}).eq('id',owner.id);
  if(original.data)await admin.from('member_profiles').upsert(original.data);else await admin.from('member_profiles').delete().eq('member_id',owner.id);
  if(settings.data)await admin.from('member_directory_settings').upsert(settings.data);else await admin.from('member_directory_settings').delete().eq('member_id',owner.id);
  await admin.storage.from('member-photos').remove([path]);await admin.from('profile_photo_cleanup').delete().eq('path',path);
 }
});

test('100人の会員一覧を20件ずつ安定して表示し、非掲載会員を除外する',async()=>{
 const {admin,publicClient}=localClients(),viewer=publicClient();
 await viewer.auth.signInWithPassword({email:'multi@example.test',password:readFixturePassword()});
 const ids:string[]=[],prefix=`B14-${randomUUID().slice(0,8)}`;
 try {
  for(let n=0;n<101;n++) {const r=await admin.auth.admin.createUser({email:`b14-${randomUUID()}@example.test`,email_confirm:true});assert.equal(r.error,null);ids.push(r.data.user!.id);}
  assert.equal((await admin.from('members').insert(ids.map((id,n)=>({id,display_name:`${prefix}-${String(n).padStart(3,'0')}`})))).error,null);
  assert.equal((await admin.from('member_directory_settings').insert(ids.map((member_id,n)=>({member_id,listed:n<100,consent_at:new Date().toISOString()})))).error,null);
  const seen:string[]=[];
  for(let page=1;page<=5;page++){const r=await viewer.rpc('member_directory',{keyword:prefix,page_number:page});assert.equal(r.error,null);assert.equal(r.data!.total,100);assert.equal(r.data!.items.length,20);seen.push(...r.data!.items.map(m=>m.id));}
  assert.equal(new Set(seen).size,100);assert.ok(!seen.includes(ids[100]));
  assert.equal((await viewer.rpc('member_directory',{keyword:prefix,page_number:6})).data!.items.length,0);
 } finally {for(const id of ids)await admin.auth.admin.deleteUser(id);await admin.from('profile_audit').delete().in('member_id',ids);}
});
