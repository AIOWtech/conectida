"use client";
import {FormEvent,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {useRouter} from "next/navigation";
type Community={id:string;name:string;slug:string;description:string;role:string;status:string};
type Discussion={id:string;community_id:string;author_id:string;body:string;created_at:string};
type Request={community_id:string;community_name:string;user_id:string;username:string|null;display_name:string|null};
export default function CommunityWorkspace({currentUserId,communities,discussions,requests}:{currentUserId:string;communities:Community[];discussions:Discussion[];requests:Request[]}){
 const router=useRouter();
 const [drafts,setDrafts]=useState<Record<string,string>>({});const [busy,setBusy]=useState<string|null>(null);const [message,setMessage]=useState("");
 async function post(event:FormEvent<HTMLFormElement>,communityId:string){event.preventDefault();const body=(drafts[communityId]??"").trim();if(!body)return;setBusy(communityId);setMessage("");
  try{const supabase=createClient();const {data:auth}=await supabase.auth.getUser();if(!auth.user||auth.user.id!==currentUserId)throw new Error("Your session expired.");
   const {error}=await supabase.from("community_discussions").insert({community_id:communityId,author_id:currentUserId,body});if(error)throw error;setDrafts(s=>({...s,[communityId]:""}));setMessage("Discussion published.");router.refresh();
  }catch(e){setMessage(e instanceof Error?e.message:"Discussion could not be published.");}finally{setBusy(null);}
 }
 async function approve(request:Request){setBusy(request.user_id);setMessage("");try{const supabase=createClient();const {error}=await supabase.from("community_members").update({status:"active"}).eq("community_id",request.community_id).eq("user_id",request.user_id).eq("status","pending");if(error)throw error;setMessage("Member approved.");router.refresh();}catch(e){setMessage(e instanceof Error?e.message:"Request could not be approved.");}finally{setBusy(null);}}
 return <section style={wrap}>
  {communities.filter(c=>c.status==="active").map(c=><article key={c.id} style={card}>
   <div style={top}><strong>{c.name}</strong><small>Private community · Invite slug: {c.slug}</small></div>
   {requests.filter(r=>r.community_id===c.id).length>0?<section style={sub}><strong>Join requests</strong>{requests.filter(r=>r.community_id===c.id).map(r=><div key={r.user_id} style={requestRow}><span>{r.display_name||"Conectida member"} {r.username?"@"+r.username:""}</span><button type="button" disabled={busy===r.user_id} onClick={()=>approve(r)}>Approve</button></div>)}</section>:null}
   <section style={sub}><strong>Discussions</strong>
    {discussions.filter(d=>d.community_id===c.id).map(d=><div key={d.id} style={discussion}><p>{d.body}</p><small>{new Date(d.created_at).toLocaleString()}{d.author_id===currentUserId?" · You":""}</small></div>)}
    {!discussions.some(d=>d.community_id===c.id)?<small style={muted}>No discussions yet. Start the first one.</small>:null}
    <form onSubmit={e=>post(e,c.id)} style={form}><textarea value={drafts[c.id]??""} onChange={e=>setDrafts(s=>({...s,[c.id]:e.target.value.slice(0,3000)}))} maxLength={3000} rows={2} placeholder={"Share something with "+c.name+"…"} /><button disabled={busy===c.id||!(drafts[c.id]??"").trim()}>Publish</button></form>
   </section>
  </article>)}
  {message?<p role="status" style={muted}>{message}</p>:null}
 </section>;
}
const wrap:React.CSSProperties={display:"grid",gap:13};
const card:React.CSSProperties={padding:18,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:14};
const top:React.CSSProperties={display:"grid",gap:4};
const sub:React.CSSProperties={display:"grid",gap:8,paddingTop:10,borderTop:"1px solid #eef0f5"};
const requestRow:React.CSSProperties={display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,fontSize:12};
const discussion:React.CSSProperties={padding:10,background:"#f8f9fc",borderRadius:9};
const form:React.CSSProperties={display:"grid",gap:8};
const muted:React.CSSProperties={fontSize:11,color:"#858d9e",margin:0};
