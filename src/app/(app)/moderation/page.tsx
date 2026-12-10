import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ModerationPanel from "./moderation-panel";
export default async function ModerationPage(){
 const supabase=await createClient(); const {data:claims}=await supabase.auth.getClaims(); if(!claims?.claims) redirect("/login");
 const {data:isModerator}=await supabase.rpc("is_conectida_moderator");
 if(!isModerator) redirect("/home");
 const {data:reports}=await supabase.from("member_reports").select("id,reporter_id,target_user_id,target_post_id,reason,details,status,created_at").order("created_at",{ascending:false}).limit(100);
 const userIds=[...new Set((reports??[]).map(r=>r.target_user_id).filter((id):id is string=>!!id))];
 const postIds=[...new Set((reports??[]).map(r=>r.target_post_id).filter((id):id is string=>!!id))];
 const [{data:profiles},{data:posts}]=await Promise.all([
  userIds.length?supabase.from("profiles").select("id,display_name,username").in("id",userIds):Promise.resolve({data:[] as {id:string;display_name:string;username:string}[]}),
  postIds.length?supabase.from("posts").select("id,body,moderation_status").in("id",postIds):Promise.resolve({data:[] as {id:string;body:string;moderation_status:string}[]})
 ]);
 const profileMap=new Map((profiles??[]).map(p=>[p.id,p]));
 const postMap=new Map((posts??[]).map(p=>[p.id,p]));
 const items=(reports??[]).map(r=>{const p=r.target_user_id?profileMap.get(r.target_user_id):null;const post=r.target_post_id?postMap.get(r.target_post_id):null;return {...r,target_label:p?(`${p.display_name} (@${p.username})`):post?"Post report":"Target unavailable",target_excerpt:post?.body??""};});
 return <main style={shell}><header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/notifications" style={nav}>Notifications</Link></header><section style={content}><Link href="/home" style={back}>← Back to home</Link><div style={eyebrow}>TRUST & SAFETY</div><h1 style={heading}>Moderation dashboard</h1><p style={muted}>Review reports, record decisions and remove reported posts when necessary. Actions are logged.</p><ModerationPanel reports={items}/></section></main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 max(20px,calc((100% - 1040px)/2))",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const nav:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700};
const content:React.CSSProperties={width:"min(760px,calc(100% - 32px))",margin:"34px auto",display:"grid",gap:14};
const back:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none"};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:1.3,fontWeight:800,color:"#8879ce"};
const heading:React.CSSProperties={margin:"-9px 0 0",fontSize:30,letterSpacing:-1.1};
const muted:React.CSSProperties={margin:"-8px 0 4px",fontSize:12,lineHeight:1.7,color:"#858d9e"};
