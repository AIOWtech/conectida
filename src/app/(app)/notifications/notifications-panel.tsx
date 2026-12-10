"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
type Notification = {id:string;kind:string;title:string;body:string;href:string;read_at:string|null;created_at:string};
export default function NotificationsPanel({items,userId}:{items:Notification[];userId:string}) {
 const [rows,setRows]=useState(items); const [busy,setBusy]=useState<string|null>(null); const router=useRouter();
 useEffect(()=>{const supabase=createClient();const channel=supabase.channel("conectida-notifications-"+userId).on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:"user_id=eq."+userId},payload=>{const incoming=payload.new as Notification;setRows(current=>current.some(row=>row.id===incoming.id)?current:[incoming,...current]);}).subscribe();return()=>{void supabase.removeChannel(channel);};},[userId]);
 async function markRead(id:string) {
  setBusy(id);
  const supabase=createClient();
  const {error}=await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("id",id);
  if(!error) setRows(current=>current.map(row=>row.id===id?{...row,read_at:new Date().toISOString()}:row));
  setBusy(null); if(error) router.refresh();
 }
 async function markAll() {
  const unread=rows.filter(row=>!row.read_at);
  if(!unread.length) return;
  setBusy("all"); const supabase=createClient();
  const {error}=await supabase.from("notifications").update({read_at:new Date().toISOString()}).in("id",unread.map(row=>row.id));
  if(!error) setRows(current=>current.map(row=>({...row,read_at:row.read_at??new Date().toISOString()})));
  setBusy(null); if(error) router.refresh();
 }
 return <section style={{display:"grid",gap:10}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><p style={muted}>{rows.filter(r=>!r.read_at).length} unread</p><button disabled={busy!==null||!rows.some(r=>!r.read_at)} onClick={markAll} style={button}>Mark all read</button></div>
  {!rows.length?<div style={card}><strong>You’re all caught up.</strong><p style={muted}>New connection and report updates will appear here.</p></div>:rows.map(row=><article key={row.id} style={{...card,borderColor:row.read_at?"#e7eaf1":"#cfc7ff",background:row.read_at?"#fff":"#fbfaff"}}>
   <div style={{display:"flex",justifyContent:"space-between",gap:12}}><strong style={{fontSize:14}}>{row.title}</strong>{!row.read_at&&<span style={dot}/>}</div>
   <p style={body}>{row.body}</p><div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span style={muted}>{new Date(row.created_at).toLocaleString()}</span><div style={{display:"flex",gap:12,alignItems:"center"}}><Link href={row.href} style={link} onClick={()=>{if(!row.read_at) void markRead(row.id)}}>Open</Link>{!row.read_at&&<button disabled={busy!==null} onClick={()=>void markRead(row.id)} style={button}>{busy===row.id?"Saving…":"Mark read"}</button>}</div></div>
  </article>)}
 </section>;
}
const card:React.CSSProperties={padding:17,border:"1px solid #e7eaf1",borderRadius:12,background:"#fff",display:"grid",gap:9};
const muted:React.CSSProperties={margin:0,fontSize:11,color:"#858d9e"};
const body:React.CSSProperties={margin:0,fontSize:13,lineHeight:1.7,color:"#596174"};
const button:React.CSSProperties={border:"1px solid #e1e5ed",borderRadius:7,padding:"7px 10px",background:"#fff",color:"#697386",fontSize:11,fontWeight:700,cursor:"pointer"};
const link:React.CSSProperties={fontSize:12,color:"#705bd9",fontWeight:700,textDecoration:"none"};
const dot:React.CSSProperties={width:8,height:8,borderRadius:"50%",background:"#705bd9",flexShrink:0,marginTop:5};
