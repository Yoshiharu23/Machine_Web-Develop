import assert from "node:assert/strict";
import { test } from "node:test";
import { localClients } from "../../scripts/lib/local-supabase.ts";
import { readFixturePassword } from "../../scripts/lib/fixtures.ts";
import { emptyProfile, profileFields } from "../../src/features/profile/validation.ts";

test("基本情報は本人だけが追加・更新・消去でき、他人・運用者・停止会員の参照や所有者改ざんを拒否する", async () => {
  const { admin, publicClient } = localClients();
  async function login(email: string) { const client = publicClient(); const result = await client.auth.signInWithPassword({ email, password: readFixturePassword() }); assert.equal(result.error, null); return { client, id: result.data.user!.id }; }
  const member = await login("member@example.test"), lead = await login("lead@example.test");
  const original = await admin.from("member_profiles").select("*").eq("member_id", member.id).maybeSingle();
  assert.equal(original.error, null);
  try {
    const value = { member_id: member.id, ...emptyProfile, university: "架空大学", faculty: "経済学部", academic_department: "経済学科", study_year: "b2" };
    assert.equal((await member.client.from("member_profiles").upsert(value)).error, null);
    assert.equal((await member.client.from("member_profiles").select("*")).data?.length, 1);
    assert.deepEqual((await lead.client.from("member_profiles").select("*").eq("member_id", member.id)).data, []);
    assert.equal((await publicClient().from("member_profiles").select("*")).error?.code, "42501");
    assert.deepEqual((await lead.client.from("member_profiles").update({ faculty: "改ざん" }).eq("member_id", member.id).select("member_id")).data, []);
    assert.equal((await lead.client.from("member_profiles").upsert(value)).error?.code, "42501");
    assert.equal((await member.client.from("member_profiles").update({ member_id: lead.id }).eq("member_id", member.id)).error?.code, "42501");
    for (const change of [{ university: "大".repeat(101) }, { faculty: "   " }, { study_year: "b7" }]) assert.equal((await member.client.from("member_profiles").update(change).eq("member_id", member.id)).error?.code, "23514");
    assert.equal((await member.client.from("member_profiles").upsert({ member_id: member.id, ...emptyProfile })).error, null);
    assert.deepEqual((await member.client.from("member_profiles").select(profileFields).eq("member_id", member.id).single()).data, emptyProfile);
    assert.equal((await member.client.from("member_profiles").delete().eq("member_id", member.id)).error?.code, "42501");
    assert.equal((await admin.from("members").update({ status: "suspended" }).eq("id", member.id)).error, null);
    assert.deepEqual((await member.client.from("member_profiles").select("*")).data, []);
    assert.equal((await member.client.from("member_profiles").upsert(value)).error?.code, "42501");
  } finally {
    await admin.from("members").update({ status: "active" }).eq("id", member.id);
    if (original.data) await admin.from("member_profiles").upsert(original.data);
    else await admin.from("member_profiles").delete().eq("member_id", member.id);
  }
});
