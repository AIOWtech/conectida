import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import NewConversation from "./new-conversation";
export default async function MessagesPage(){
 const supabase=await createClient();const {data:claims}=await supabase.auth.getClaims();if(!claims?.claims)redirect("/login");
 return <main style={shell}><header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/home" style={nav}>Back to home</Link></header><section style={content}><small style={eyebrow}>PRIVATE NETWORK</small><h1 style={heading}>Messages</h1><p style={muted}>Start a private conversation with someone you have already approved as a connection. Messaging is unavailable when either person has blocked the other.</p><NewConversation currentUserId={claims.claims.sub as string}/><section style={card}><strong>Your conversations</strong><p style={muted}>Your conversation inbox is being connected to the live messaging experience. Existing conversations will appear here when that part is ready.</p><span style={tag}>Inbox under production</span></section></section></main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 24px",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const nav:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700};
const content:React.CSSProperties={width:"min(680px,calc(100% - 32px))",margin:"36px auto",display:"grid",gap:13};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:1.3,fontWeight:800,color:"#8879ce"};
const heading:React.CSSProperties={margin:0,fontSize:30};
const muted:React.CSSProperties={margin:0,fontSize:12,lineHeight:1.7,color:"#858d9e"};
const card:React.CSSProperties={padding:20,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:10};
const tag:React.CSSProperties={fontSize:10,color:"#8879ce",fontWeight:700};
