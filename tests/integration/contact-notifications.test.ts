import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import { dispatchContactEvents, type ContactJob } from "../../scripts/lib/contact-notifications.ts";
const {admin,publicClient}=localClients();
async function fixture(){
  const id=randomUUID(),session=createHash("sha256").update(randomUUID()).digest("hex");
  assert.equal((await admin.from("contact_identities").insert({id,email:`${id}@example.test`,verified_at:new Date().toISOString()})).error,null);
  assert.equal((await admin.from("contact_sessions").insert({digest:session,identity_id:id})).error,null);
  const created=await admin.rpc("create_contact_intake",{verified_identity:id,submission_id:randomUUID(),selected_category:"other",display_nickname:"",message_body:"非公開の相談本文"});assert.equal(created.error,null);
  const client=publicClient();const login=await client.auth.signInWithPassword({email:"operator@example.test",password:readFixturePassword()});assert.equal(login.error,null);
  const actor=login.data.user!.id;assert.equal((await admin.from("contact_staff").insert({member_id:actor})).error,null);
  return {id,session,thread:created.data!,actor,client,cleanup:async()=>{await admin.from("contact_staff").delete().eq("member_id",actor);await admin.from("contact_threads").delete().eq("identity_id",id);await admin.from("contact_identities").delete().eq("id",id);}};
}
test("取得だけでは既読にせず、表示済みIDを既読にしても同時着信の未読を残す",async()=>{
  const f=await fixture();
  const requester=async(operation:string,payload:unknown={})=>{const r=await admin.rpc("contact_session_action",{session_digest:f.session,operation,payload});assert.equal(r.error,null);return r.data as {threads?:{id:string;unread:number}[];messages?:{id:string}[];error?:string};};
  const staff=async(operation:string,payload:unknown={})=>{const r=await f.client.rpc("contact_staff_action",{operation,payload});assert.equal(r.error,null);return r.data as {threads?:{id:string;unread:number}[];messages?:{id:string}[]};};
  try{
    assert.equal((await staff("list")).threads?.find(t=>t.id===f.thread)?.unread,1);
    const first=(await staff("read",{id:f.thread})).messages!;
    assert.equal((await staff("list")).threads?.find(t=>t.id===f.thread)?.unread,1);
    assert.equal((await admin.from("contact_messages").insert({thread_id:f.thread,sender:"requester",body:"同時到着"})).error,null);
    await staff("seen",{id:f.thread,message_ids:first.map(m=>m.id)});
    assert.equal((await staff("list")).threads?.find(t=>t.id===f.thread)?.unread,1);
    assert.equal((await admin.from("contact_messages").insert({thread_id:f.thread,sender:"staff",body:"担当返信1"})).error,null);
    const displayed=(await requester("read",{id:f.thread})).messages!;
    assert.equal((await admin.from("contact_messages").insert({thread_id:f.thread,sender:"staff",body:"担当返信2"})).error,null);
    await requester("seen",{id:f.thread,message_ids:displayed.map(m=>m.id)});
    assert.equal((await requester("list")).threads?.find(t=>t.id===f.thread)?.unread,1);
    await requester("seen",{id:f.thread,message_ids:displayed.map(m=>m.id)});
    assert.equal((await requester("list")).threads?.find(t=>t.id===f.thread)?.unread,1);
    assert.equal((await requester("seen",{id:randomUUID(),message_ids:displayed.map(m=>m.id)})).error,"not_found");
    await admin.from("contact_staff").delete().eq("member_id",f.actor);
    assert.equal((await f.client.rpc("contact_staff_action",{operation:"seen",payload:{id:f.thread,message_ids:[]}})).error?.code,"42501");
  }finally{await f.cleanup();}
});
test("配送を排他取得し、失敗後は再試行、5回で停止、権限付き手動再送と古い完了通知を検証",async()=>{
  const f=await fixture();
  try{
    const events=await admin.from("contact_events").select("id").eq("thread_id",f.thread);const ids=events.data!.map(e=>e.id);
    const claim=()=>admin.rpc("claim_contact_events",{batch_size:10,target_events:ids});
    const pair=await Promise.all([claim(),claim()]);for(const r of pair)assert.equal(r.error,null);
    const jobs=pair.flatMap(r=>r.data as ContactJob[]);assert.equal(jobs.length,1);const job=jobs[0];
    assert.equal((await admin.rpc("finish_contact_event",{event_id:job.id,token:randomUUID(),delivered:true})).data,false);
    assert.equal((await admin.rpc("finish_contact_event",{event_id:job.id,token:job.lease_token,delivered:false})).data,true);
    assert.equal((await claim()).data instanceof Array,true);assert.deepEqual((await claim()).data,[]);
    for(let count=2;count<=5;count++){
      await admin.from("contact_events").update({next_attempt_at:new Date(Date.now()-1000).toISOString()}).in("id",ids);
      const summary=await dispatchContactEvents(admin,async()=>{throw new Error("secret/raw provider error must not persist");},ids);
      assert.equal(summary.failed,1);
    }
    await admin.from("contact_events").update({next_attempt_at:new Date(Date.now()-1000).toISOString()}).in("id",ids);
    assert.deepEqual((await claim()).data,[]);
    assert.equal((await admin.from("contact_events").select("last_error,attempts").eq("id",job.id).single()).data?.last_error,"delivery_failed");
    const retry=await f.client.rpc("contact_staff_action",{operation:"retry_notification",payload:{id:f.thread,event_id:job.id}});assert.equal(retry.error,null);
    const sent=await dispatchContactEvents(admin,async(_,notice)=>{assert.equal(notice.channel,"slack");assert.equal(notice.recipient,null);assert.ok(!notice.text.includes("非公開"));assert.ok(!notice.text.includes("@"));assert.ok(notice.text.includes(f.thread));},ids);
    assert.equal(sent.sent,1);
    assert.equal((await admin.rpc("finish_contact_event",{event_id:job.id,token:job.lease_token,delivered:false})).data,false);
    assert.deepEqual((await claim()).data,[]);
    assert.equal((await admin.from("contact_messages").select("body").eq("thread_id",f.thread)).data?.[0].body,"非公開の相談本文");
    assert.equal((await publicClient().rpc("claim_contact_events",{batch_size:1})).error?.code,"42501");
  }finally{await f.cleanup();}
});

test("配送中断のリースを回収し、期限切れの完了報告と自動再試行上限を守る",async()=>{
  const f=await fixture();
  try{
    const rows=await admin.from("contact_events").select("id").eq("thread_id",f.thread);const ids=rows.data!.map(e=>e.id);
    const claim=async()=>{const r=await admin.rpc("claim_contact_events",{batch_size:1,target_events:ids});assert.equal(r.error,null);return r.data as ContactJob[];};
    const first=(await claim())[0];assert.ok(first);
    await admin.from("contact_events").update({lease_until:new Date(Date.now()-1000).toISOString()}).in("id",ids);
    const second=(await claim())[0];assert.ok(second);assert.notEqual(first.lease_token,second.lease_token);
    assert.equal((await admin.rpc("finish_contact_event",{event_id:first.id,token:first.lease_token,delivered:true})).data,false);
    await admin.from("contact_events").update({attempts:5,lease_until:new Date(Date.now()-1000).toISOString()}).in("id",ids);
    assert.deepEqual(await claim(),[]);
    const failed=await admin.from("contact_events").select("state,last_error").eq("id",first.id).single();
    assert.equal(failed.data?.state,"failed");assert.equal(failed.data?.last_error,"lease_expired");
  }finally{await f.cleanup();}
});
