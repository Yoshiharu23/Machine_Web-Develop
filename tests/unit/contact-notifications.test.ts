import assert from "node:assert/strict";
import { test } from "node:test";
import { contactNotification, type ContactJob } from "../../scripts/lib/contact-notifications.ts";
test("通知本文は受付番号と固定サイトURLのみで、Slackへ宛先メールを出さない",()=>{
  const base={id:"event",thread_id:"thread",lease_token:"secret",recipient:"private@example.test"};
  for(const kind of ["intake","requester_reply","staff_reply"] as const){
    const payload=contactNotification({...base,kind} as ContactJob);
    assert.equal(payload.channel,kind==="staff_reply"?"mail":"slack");
    assert.equal(payload.recipient,kind==="staff_reply"?base.recipient:null);
    assert.ok(!payload.text.includes(base.lease_token));assert.ok(!payload.text.includes(base.recipient));
    assert.equal(payload.text.split("\n").length,2);
  }
});
