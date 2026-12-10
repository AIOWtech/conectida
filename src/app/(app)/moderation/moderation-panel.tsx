"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
type Report={id:string;reporter_id:string;target_user_id:string|null;target_post_id:string|null;reason:string;details:string;status:string;created_at:string;target_label:string;target_excerpt:string};
export default function ModerationPanel({reports}:{reports:Report[]}){
 const [rows,setRows]=useState(reports); const [notes,setNotes]=useState<Record<string,string>>({}); const [busy,setBusy]=useState<string|null>(null); const [message,setMessage]=useState("");
 async function act(id:string,decision:"reviewing"|"resolved"|"dismissed"|"post_removed"){
  setBusy(id);setMessage(""); const supabase=createClient();
  const {error}=await supabase.rpc("moderate_member_report",{report_id:id,decision,moderator_note:notes[id]??""});
  if(error){setMessage(error.message);setBusy(null);return;}
  setRows(current=>current.map(row=>row.id===id?{...row,status:decision==="post_removed"?"resolved":decision}:row));
  setBusy(null);
 }
 const open=rows.filter(r=>r.status==="open"||r.status==="reviewing");
 return <div style={{display:"grid",gap:12}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><p style={muted}>{open.length} awaiting review · {rows.length} total loaded</p><span style={pill}>Moderator area</span></div>
  {message&&<p role="alert" style={{color:"#b04b59",fontSize:12}}>{message}</p>}
  {!rows.length?<section style={card}><strong>No reports to review.</strong><p style={muted}>New member reports will appear here.</p></section>:rows.map(row=><article key={row.id} style={card}>
   <div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><strong style={{fontSize:14}}>{row.target_post_id?"Reported post":"Reported profile"}</strong><span style={status}>{row.status}</span></div>
   <p style={muted}>Reason: {row.reason.replaceAll("_"," ")} · {new Date(row.created_at).toLocaleString()}</p>
   <p style={target}>{row.target_label}</p>{row.target_excerpt&&<p style={excerpt}>{row.target_excerpt}</p>}
   {row.details&&<blockquote style={quote}>{row.details}</blockquote>}
   <label style={muted}>Internal moderator note<textarea value={notes[row.id]??""} onChange={e=>setNotes(v=>({...v,[row.id]:e.target.value}))} maxLength={500} rows={2} style={textarea}/></label>
   <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
    {row.status==="open"&&<button disabled={busy!==null} onClick={()=>void act(row.id,"reviewing")} style={button}>Start review</button>}
    <button disabled={busy!==null} onClick={()=>void act(row.id,"resolved")} style={button}>Resolve</button>
    <button disabled={busy!==null} onClick={()=>void act(row.id,"dismissed")} style={button}>Dismiss</button>
    {row.target_post_id&&<button disabled={busy!==null} onClick={()=>void act(row.id,"post_removed")} style={danger}>{busy===row.id?"Saving…":"Remove reported post"}</button>}
   </div>
  </article>)}
 </div>;
}
const card:React.CSSProperties={padding:17,border:"1px solid #e7eaf1",borderRadius:12,background:"#fff",display:"grid",gap:10};
const muted:React.CSSProperties={margin:0,fontSize:11,color:"#858d9e"};
const target:React.CSSProperties={margin:0,fontSize:13,fontWeight:700};
const excerpt:React.CSSProperties={margin:0,fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap",color:"#596174"};
const quote:React.CSSProperties={margin:0,padding:10,borderLeft:"3px solid #c9c1f5",background:"#faf9ff",fontSize:12,whiteSpace:"pre-wrap"};
const textarea:React.CSSProperties={display:"block",width:"100%",marginTop:5,padding:9,border:"1px solid #e2e6ef",borderRadius:8,font:"inherit",fontSize:12};
const button:React.CSSProperties={border:"1px solid #e1e5ed",borderRadius:7,padding:"8px 11px",background:"#fff",color:"#596174",fontSize:11,fontWeight:700,cursor:"pointer"};
const danger:React.CSSProperties={border:0,borderRadius:7,padding:"8px 11px",background:"#a94455",color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer"};
const status:React.CSSProperties={fontSize:10,textTransform:"uppercase",letterSpacing:.6,color:"#7664c7",fontWeight:800};
const pill:React.CSSProperties={fontSize:10,padding:"5px 8px",borderRadius:99,background:"#eeeaff",color:"#705bd9",fontWeight:800};
