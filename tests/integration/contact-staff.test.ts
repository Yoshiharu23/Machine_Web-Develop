import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
const {admin,publicClient}=localClients();
test("指定担当だけが返信・状態更新でき、同時再送をまとめ、古い状態からの上書きと許可回収後を拒否",async()=>{
  const staff=publicClient();const login=await staff.auth.signInWithPassword({email:"operator@example.test",password:readFixturePassword()});assert.equal(login.error,null);const actor=login.data.user!.id;
  const id=randomUUID();assert.equal((await admin.from("contact_identities").insert({id,email:`${id}@example.test`,verified_at:new Date().toISOString()})).error,null);
  try{
    assert.equal((await staff.rpc("contact_staff_action",{operation:"list"})).error?.code,"42501");
    assert.equal((await publicClient().rpc("contact_staff_action",{operation:"list"})).error?.code,"42501");
    assert.equal((await admin.from("contact_staff").insert({member_id:actor})).error,null);
    const created=await admin.rpc("create_contact_intake",{verified_identity:id,submission_id:randomUUID(),selected_category:"other",display_nickname:"",message_body:"架空の相談"});assert.equal(created.error,null);const thread=created.data!;
    const read=await staff.rpc("contact_staff_action",{operation:"read",payload:{id:thread}});assert.equal(read.error,null);
    const revision=(read.data as {thread:{revision:number}}).thread.revision;
    const payload={id:thread,revision,request_id:randomUUID(),body:"サイトからの返信です。"};
    const pair=await Promise.all([staff.rpc("contact_staff_action",{operation:"reply",payload}),staff.rpc("contact_staff_action",{operation:"reply",payload})]);
    for(const r of pair){assert.equal(r.error,null);assert.equal((r.data as {error?:string}).error,undefined);}assert.deepEqual(pair[0].data,pair[1].data);
    assert.equal((await admin.from("contact_messages").select("id").eq("thread_id",thread)).data?.length,2);
    const stale=await staff.rpc("contact_staff_action",{operation:"reply",payload:{...payload,request_id:randomUUID(),body:"古い画面の返信"}});assert.equal((stale.data as {error:string}).error,"conflict");
    const current=(pair[0].data as {revision:number}).revision;
    const completed=await staff.rpc("contact_staff_action",{operation:"status",payload:{id:thread,revision:current,request_id:randomUUID(),status:"completed"}});assert.equal(completed.error,null);assert.equal((completed.data as {status:string}).status,"completed");
    const events=await admin.from("contact_events").select("kind").eq("thread_id",thread);assert.deepEqual(events.data?.map(e=>e.kind).sort(),["intake","staff_reply"]);
    await admin.from("contact_staff").delete().eq("member_id",actor);
    assert.equal((await staff.rpc("contact_staff_action",{operation:"reply",payload})).error?.code,"42501");
  } finally{await admin.from("contact_staff").delete().eq("member_id",actor);await admin.from("contact_threads").delete().eq("identity_id",id);await admin.from("contact_identities").delete().eq("id",id);}
});
