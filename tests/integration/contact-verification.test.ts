import assert from "node:assert/strict";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
const { admin, publicClient } = localClients();
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
async function issue(email: string) {
  const challenge = randomUUID(); const digest = hash(randomBytes(32).toString("hex"));
  const r = await admin.rpc("request_contact_code", { target_email: email, new_challenge: challenge, new_digest: digest });
  assert.equal(r.error,null); assert.equal(r.data,true); return { challenge, digest };
}
async function verify(c: {challenge: string; digest: string}) {
  const session = hash(randomUUID());
  const r = await admin.rpc("verify_contact_code", { challenge:c.challenge, supplied_digest:c.digest, session_digest:session });
  assert.equal(r.error,null);assert.equal(r.data,true);return session;
}
async function cleanup(email: string) {
  const identity = await admin.from("contact_identities").select("id").eq("email",email).maybeSingle();
  if(identity.data) { await admin.from("contact_threads").delete().eq("identity_id",identity.data.id); await admin.from("contact_identities").delete().eq("id",identity.data.id); }
  await admin.from("contact_challenges").delete().eq("email",email);
}
test("コードは単回・期限付き、5回失敗で無効、再発行でも累積制限を保持",async()=>{
  const email=`${randomUUID()}@example.test`;
  try {
    let c=await issue(email);
    const early=await admin.rpc("request_contact_code",{target_email:email,new_challenge:randomUUID(),new_digest:hash("new")}); assert.equal(early.data,false);
    for(let i=0;i<5;i++) assert.equal((await admin.rpc("verify_contact_code",{challenge:c.challenge,supplied_digest:hash("wrong"),session_digest:hash(randomUUID())})).data,false);
    assert.equal((await admin.rpc("verify_contact_code",{challenge:c.challenge,supplied_digest:c.digest,session_digest:hash(randomUUID())})).data,false);
    const old=c;
    await admin.from("contact_challenges").update({last_sent_at:new Date(Date.now()-61000).toISOString()}).eq("email",email);
    c=await issue(email);
    assert.equal((await admin.from("contact_challenges").select("failures").eq("email",email).single()).data?.failures,5);
    assert.equal((await admin.rpc("verify_contact_code",{challenge:old.challenge,supplied_digest:old.digest,session_digest:hash(randomUUID())})).data,false);
    await admin.from("contact_challenges").update({expires_at:new Date(Date.now()-1).toISOString()}).eq("email",email);
    assert.equal((await admin.rpc("verify_contact_code",{challenge:c.challenge,supplied_digest:c.digest,session_digest:hash(randomUUID())})).data,false);
    await admin.from("contact_challenges").update({last_sent_at:new Date(Date.now()-61000).toISOString()}).eq("email",email);
    c=await issue(email);
    const results=await Promise.all([1,2].map(()=>admin.rpc("verify_contact_code",{challenge:c.challenge,supplied_digest:c.digest,session_digest:hash(randomUUID())})));
    assert.equal(results.filter(r=>r.data===true).length,1);
  } finally { await cleanup(email); }
});
test("本人の受付・閲覧・追記・再開だけ許可し、他人/失効セッションを拒否",async()=>{
  const a=`${randomUUID()}@example.test`,b=`${randomUUID()}@example.test`;
  try {
    const sa=await verify(await issue(a)),sb=await verify(await issue(b));
    const action=async(session: string,operation: string,payload: Record<string,string>={})=>{
      const r=await admin.rpc("contact_session_action",{session_digest:session,operation,payload});assert.equal(r.error,null);return r.data as {id?:string;error?:string;messages?:unknown[]};
    };
    const created=await action(sa,"create",{request_id:randomUUID(),category:"other",nickname:"",body:"最初の相談"});assert.ok(created.id);const id=created.id!;
    assert.equal((await action(sb,"read",{id})).error,"not_found");
    assert.equal((await action(sb,"reply",{id,body:"不正",request_id:randomUUID()})).error,"not_found");
    assert.equal((await action(sa,"read",{id})).messages?.length,1);
    // 時間を待たずに境界を作る。架空データだけを操作する。
    await admin.from("contact_messages").update({created_at:new Date(Date.now()-5000).toISOString()}).eq("thread_id",id);
    await admin.from("contact_threads").update({status:"completed",completed_at:new Date(Date.now()-29*86400000).toISOString()}).eq("id",id);
    const payload={id,body:"追加の相談",request_id:randomUUID()};
    const pair=await Promise.all([action(sa,"reply",payload),action(sa,"reply",payload)]);assert.equal(pair[0].id,pair[1].id);
    assert.equal((await admin.from("contact_threads").select("status").eq("id",id).single()).data?.status,"unhandled");
    await admin.from("contact_threads").update({status:"completed",completed_at:new Date(Date.now()-31*86400000).toISOString()}).eq("id",id);
    assert.equal((await action(sa,"reply",{...payload,request_id:randomUUID()})).error,"closed");
    await admin.from("contact_sessions").update({expires_at:new Date(Date.now()-1).toISOString()}).eq("digest",sa);
    assert.equal((await action(sa,"read",{id})).error,"unauthorized");
    for(const table of ["contact_challenges","contact_sessions","contact_auth_budget"] as const) assert.equal((await publicClient().from(table).select("*")).error?.code,"42501");
    assert.equal((await publicClient().rpc("contact_session_action",{session_digest:sb,operation:"list"})).error?.code,"42501");
  } finally { await cleanup(a);await cleanup(b); }
});
