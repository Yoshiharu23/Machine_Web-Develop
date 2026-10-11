import {test,expect} from '@playwright/test';
import sharp from 'sharp';
import {localClients} from '../../scripts/lib/local-supabase';
import {readFixturePassword} from '../../scripts/lib/fixtures';
const {admin}=localClients();
test('会員プロフィールを共有・検索・写真登録し、撤回・画像エラー・削除を確認する',async({page})=>{
 await page.goto('/login');await page.getByLabel('メールアドレス').fill('member@example.test');await page.getByLabel('パスワード',{exact:true}).fill(readFixturePassword());await page.getByRole('button',{name:'ログイン',exact:true}).click();await expect(page).toHaveURL(/\/app$/);
 const member=(await(await page.request.get('/api/me')).json()).member;
 const previous=await admin.from('member_directory_settings').select('*').eq('member_id',member.id).maybeSingle();
 const basic=await admin.from('member_profiles').select('*').eq('member_id',member.id).maybeSingle();
 const api='/api/me/directory',origin='http://127.0.0.1:3100';
 try{
  await admin.from('member_directory_settings').delete().eq('member_id',member.id);
  await page.goto('/app/me');
  const form=page.getByRole('form',{name:'会員内の共有設定'});
  await form.getByLabel('会員一覧への掲載に同意する').check();await form.getByLabel('自己紹介を共有する').check();await form.getByLabel('写真を共有する').check();await form.getByLabel('自己紹介（任意・500文字まで）').fill('B14検証：みんなと学びたい');
  await form.getByRole('button',{name:'共有設定を保存'}).click();await expect(page.getByRole('status')).toContainText('共有設定を保存しました');
  const photo=await sharp({create:{width:30,height:20,channels:3,background:'green'}}).png().toBuffer();
  await page.getByLabel('写真を選択',{exact:true}).setInputFiles({name:'avatar.png',mimeType:'image/png',buffer:photo});
  await page.getByRole('button',{name:'写真を保存',exact:true}).click();await expect(page.getByRole('status')).toContainText('写真を保存しました');
  await expect(page.getByRole('img',{name:`${member.display_name}のプロフィール写真`})).toBeVisible();
  const image=await page.request.get(`/api/members/${member.id}/photo`);expect(image.status()).toBe(200);expect(image.headers()['cache-control']).toContain('no-store');
  await page.goto('/app/members');const card=page.getByRole('article',{name:member.display_name,exact:true});await expect(card).toContainText('B14検証');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.route('**/api/members/*/photo*',r=>r.fulfill({status:503}));await page.reload();await expect(card.getByRole('img',{name:'写真なし'})).toBeVisible();await page.unroute('**/api/members/*/photo*');
  await page.getByLabel('名前・大学',{exact:true}).fill('存在しないB14会員');await page.getByRole('button',{name:'絞り込む'}).click();await expect(page.getByText('表示するプロフィールはありません')).toBeVisible();
  await page.goto('/app/me');await form.getByLabel('会員一覧への掲載に同意する').uncheck();await form.getByRole('button',{name:'共有設定を保存'}).click();await expect(page.getByRole('status')).toContainText('共有設定を保存しました');
  await page.goto('/app/members');await expect(card).toHaveCount(0);
  await page.goto('/app/me');await page.getByText('プロフィールを削除する',{exact:true}).click();await page.getByLabel('削除する内容を確認しました').check();await page.getByRole('button',{name:'プロフィールを削除',exact:true}).click();await expect(page.getByRole('status')).toContainText('プロフィールを削除し');expect((await page.request.get(`/api/members/${member.id}/photo`)).status()).toBe(404);
  const settings=(await admin.from('member_directory_settings').select('*').eq('member_id',member.id).single()).data!;
  const payload={listed:false,bio:'',shared_fields:[],revision:settings.revision};
  expect((await page.request.patch(api,{headers:{origin:'https://evil.invalid'},data:payload})).status()).toBe(403);
  expect((await page.request.patch(api,{headers:{origin},data:{...payload,member_id:member.id}})).status()).toBe(400);
  expect((await page.request.patch(api,{headers:{origin},data:{...payload,revision:0}})).status()).toBe(409);
  // 別画面で保存した後の競合から、最新revisionを読み直して再保存できる。
  expect((await page.request.patch(api,{headers:{origin},data:{...payload,bio:'別画面からの更新'}})).status()).toBe(200);
  await form.getByLabel('自己紹介（任意・500文字まで）').fill('古い画面の入力');
  await form.getByRole('button',{name:'共有設定を保存'}).click();
  await expect(page.getByRole('region',{name:'会員内プロフィール',exact:true}).getByRole('alert')).toContainText('別の画面で更新されています');
  await page.getByRole('button',{name:'最新の設定を確認'}).click();
  await expect(form.getByLabel('自己紹介（任意・500文字まで）')).toHaveValue('別画面からの更新');
  await form.getByLabel('自己紹介（任意・500文字まで）').fill('最新の状態から再保存');
  await form.getByRole('button',{name:'共有設定を保存'}).click();
  await expect(page.getByRole('status')).toContainText('共有設定を保存しました');
  await page.route('**/api/me/directory',r=>r.fulfill({status:503,json:{error:'保存できませんでした。'}}));await form.getByLabel('自己紹介（任意・500文字まで）').fill('通信失敗でも保持');await form.getByRole('button',{name:'共有設定を保存'}).click();await expect(page.getByRole('region',{name:'会員内プロフィール',exact:true}).getByRole('alert')).toContainText('保存できません');await expect(form.getByLabel('自己紹介（任意・500文字まで）')).toHaveValue('通信失敗でも保持');await page.unroute('**/api/me/directory');
  await page.context().clearCookies();expect((await page.request.patch(api,{headers:{origin},data:payload})).status()).toBe(401);await page.goto('/app/members');await expect(page).toHaveURL(/\/login/);
 }finally{
  const current=await admin.from('member_directory_settings').select('photo_path').eq('member_id',member.id).maybeSingle();
  if(current.data?.photo_path)await admin.storage.from('member-photos').remove([current.data.photo_path]);
  if(previous.data)await admin.from('member_directory_settings').upsert(previous.data);else await admin.from('member_directory_settings').delete().eq('member_id',member.id);
  if(basic.data)await admin.from('member_profiles').upsert(basic.data);else await admin.from('member_profiles').delete().eq('member_id',member.id);
 }
});
