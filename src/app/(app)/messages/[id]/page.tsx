import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import MessageThread from "./thread";
export default async function ConversationPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const supabase=await createClient();const {data:claims}=await supabase.auth.getClaims();if(!claims?.claims)redirect("/login");
 const userId=claims.claims.sub as string;
 const [{data:conversation},{data:partner},{data:messages,error}]=await Promise.all([
  supabase.from("conversations").select("id").eq("id",id).maybeSingle(),
  supabase.rpc("get_conectida_conversation_partner",{p_conversation_id:id}),
  supabase.from("messages").select("id,sender_id,body,created_at,read_at").eq("conversation_id",id).order("created_at",{ascending:true}).limit(100)
 ]);
 if(!conversation||!partner?.length)notFound();
 return <main style={shell}><header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/messages" style={nav}>All messages</Link></header><section style={content}><Link href="/messages" style={nav}>← Back to messages</Link><small style={eyebrow}>PRIVATE CONVERSATION</small><h1 style={heading}>{partner[0].display_name||`@${partner[0].username}`}</h1><p style={muted}>Messages are limited to accepted connections. Blocking either member disables further sending.</p>{error?<p role="alert" style={muted}>Messages could not be loaded: {error.message}</p>:null}<MessageThread conversationId={id} currentUserId={userId} initialMessages={messages??[]}/></section></main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 24px",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const nav:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700};
const content:React.CSSProperties={width:"min(760px,calc(100% - 32px))",margin:"36px auto",display:"grid",gap:13};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:1.3,fontWeight:800,color:"#8879ce"};
const heading:React.CSSProperties={margin:0,fontSize:26};
const muted:React.CSSProperties={margin:0,fontSize:12,lineHeight:1.7,color:"#858d9e"};
