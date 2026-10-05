import { currentMember } from "@/lib/auth/member";
import { contactStaffConfig } from "@/lib/contact/local";
import { contactLength } from "@/features/contact/validation";
import { contactOriginAllowed } from "@/features/contact/runtime-config";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function reply(data: unknown, status=200) { return Response.json(data,{ status, headers:{ "Cache-Control":"private, no-store" } }); }
export async function POST(request: Request) {
  const config = contactStaffConfig();
  if (!config) return reply({error:"unavailable"},503);
  if(!contactOriginAllowed(request, config)) return reply({error:"forbidden"},403);
  const member=await currentMember();
  if(!member.ok) return reply({error:"forbidden"},member.status);
  if(!request.headers.get("content-type")?.startsWith("application/json")) return reply({error:"invalid"},415);
  try {
    const reader=request.body?.getReader();if(!reader) return reply({error:"invalid"},400);
    let size=0;const chunks:Uint8Array[]=[];
    while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>20000){await reader.cancel();return reply({error:"invalid"},413);}chunks.push(r.value);}
    const p=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if(!p || !["list","read","reply","status","seen","retry_notification","assign"].includes(p.action)) return reply({error:"invalid"},400);
    if(p.action!=="list" && (typeof p.id!=="string" || !uuid.test(p.id))) return reply({error:"invalid"},400);
    const payload:Record<string,unknown>=p.action==="list"?{}:{id:p.id};
    if(p.action==="seen") {
      if(!Array.isArray(p.message_ids) || p.message_ids.length>500 || !p.message_ids.every((id:unknown)=>typeof id==="string"&&uuid.test(id))) return reply({error:"invalid"},400);
      payload.message_ids=p.message_ids;
    }
    if(p.action==="retry_notification") {
      if(typeof p.event_id!=="string" || !uuid.test(p.event_id)) return reply({error:"invalid"},400);
      payload.event_id=p.event_id;
    }
    if(p.action==="reply" || p.action==="status" || p.action==="assign") {
      if(!Number.isSafeInteger(p.revision) || p.revision<0 || typeof p.request_id!=="string" || !uuid.test(p.request_id)) return reply({error:"invalid"},400);
      Object.assign(payload,{revision:p.revision,request_id:p.request_id});
      if(p.action==="reply") {
        if(typeof p.body!=="string" || !p.body.trim() || contactLength(p.body)>3000)return reply({error:"invalid"},400);
        payload.body=p.body.replace(/\r\n?/g,"\n");
      } else if(p.action==="assign") {
        if(p.assigned_to!==null && (typeof p.assigned_to!=="string" || !uuid.test(p.assigned_to)))return reply({error:"invalid"},400);
        payload.assigned_to=p.assigned_to;
      } else {
        if(!["unhandled","in_progress","completed"].includes(p.status))return reply({error:"invalid"},400);
        payload.status=p.status;
      }
    }
    const r=await member.client.rpc("contact_staff_action",{operation:p.action,payload}).abortSignal(AbortSignal.timeout(10000));
    if(r.error)return reply({error:r.error.code==="42501"?"forbidden":"unavailable"},r.error.code==="42501"?403:503);
    const data=r.data as {error?:string};return reply(data,data.error?409:200);
  } catch { return reply({error:"invalid_or_unavailable"},400); }
}
