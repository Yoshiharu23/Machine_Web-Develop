import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
const { admin, publicClient } = localClients();
test("担当割当は指定担当だけ、同時再送は一回、停止・権限回収先への割当を拒否", async () => {
  const staff=publicClient(), outsider=publicClient();
  const login=await staff.auth.signInWithPassword({email:"operator@example.test",password:readFixturePassword()});assert.equal(login.error,null);
  const other=await outsider.auth.signInWithPassword({email:"member@example.test",password:readFixturePassword()});assert.equal(other.error,null);
  const actor=login.data.user!.id,target=other.data.user!.id,id=randomUUID();
  assert.equal((await admin.from("contact_identities").insert({id,email:`${id}@example.test`,verified_at:new Date().toISOString()})).error,null);
  try {
    await admin.from("contact_staff").insert({member_id:actor});
    const created=await admin.rpc("create_contact_intake",{verified_identity:id,submission_id:randomUUID(),selected_category:"other",display_nickname:"",message_body:"担当引き継ぎの架空相談"});assert.equal(created.error,null);
    const thread=created.data!;
    const call=async(operation:string,payload:unknown={})=>{const r=await staff.rpc("contact_staff_action",{operation,payload});assert.equal(r.error,null);return r.data as {thread:{revision:number;assigned_to:string|null;assignee_active:boolean};error?:string;revision:number;assignees?:{id:string}[]};};
    const revision=(await call("read",{id:thread})).thread.revision;
    const payload={id:thread,revision,request_id:randomUUID(),assigned_to:target};
    assert.equal((await call("assign",payload)).error,"invalid_assignee");
    assert.equal((await outsider.rpc("contact_staff_action",{operation:"assign",payload})).error?.code,"42501");
    assert.equal((await admin.from("contact_staff").insert({member_id:target})).error,null);
    assert.ok((await call("list")).assignees?.some(a=>a.id===target));
    const pair=await Promise.all([call("assign",payload),call("assign",payload)]);assert.deepEqual(pair[0],pair[1]);assert.equal(pair[0].error,undefined);
    assert.equal((await call("read",{id:thread})).thread.assigned_to,target);
    assert.equal((await call("assign",{...payload,request_id:randomUUID(),assigned_to:actor})).error,"conflict");
    await admin.from("members").update({status:"suspended"}).eq("id",target);
    assert.equal((await call("read",{id:thread})).thread.assignee_active,false);
    assert.equal((await call("assign",{...payload,revision:pair[0].revision,request_id:randomUUID()})).error,"invalid_assignee");
    const cleared=await call("assign",{...payload,revision:pair[0].revision,request_id:randomUUID(),assigned_to:null});assert.equal(cleared.error,undefined);
    assert.equal((await call("read",{id:thread})).thread.assigned_to,null);
    await admin.from("members").update({status:"active"}).eq("id",target);
    await admin.from("contact_staff").delete().eq("member_id",target);
    assert.equal((await call("assign",{...payload,revision:cleared.revision,request_id:randomUUID()})).error,"invalid_assignee");
    await admin.from("contact_staff").delete().eq("member_id",actor);
    assert.equal((await staff.rpc("contact_staff_action",{operation:"assign",payload})).error?.code,"42501");
  } finally {
    await admin.from("members").update({status:"active"}).eq("id",target);
    await admin.from("contact_staff").delete().in("member_id",[actor,target]);
    await admin.from("contact_threads").delete().eq("identity_id",id);await admin.from("contact_identities").delete().eq("id",id);
  }
});
