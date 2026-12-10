import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import NotificationsPanel from "./notifications-panel";
export default async function NotificationsPage(){
 const supabase=await createClient(); const {data:claims}=await supabase.auth.getClaims(); if(!claims?.claims) redirect("/login");
 const userId=claims.claims.sub as string;
 const {data:items}=await supabase.from("notifications").select("id,kind,title,body,href,read_at,created_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(60);
 return <main style={shell}><header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/connections" style={nav}>Connections</Link></header><section style={content}><Link href="/home" style={back}>← Back to home</Link><div style={eyebrow}>YOUR ACTIVITY</div><h1 style={heading}>Notifications</h1><p style={muted}>Private updates about your connections and reports.</p><NotificationsPanel items={items??[]} userId={userId}/></section></main>;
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
