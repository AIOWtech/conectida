import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SearchMemberAction from "./search-member-action";

type Result={id:string;username:string;display_name:string;account_type:string;connection_status:string};
export default async function SearchPage({searchParams}:{searchParams:Promise<{username?:string}>}) {
  const supabase=await createClient();
  const {data:claims}=await supabase.auth.getClaims();
  if(!claims?.claims)redirect("/login");
  const currentUserId=claims.claims.sub as string;
  const {username=""}=await searchParams;
  const query=username.trim().replace(/^@/,"").toLowerCase();
  let result:Result|null=null;
  let error="";
  if(query){
    if(!/^[a-z0-9_]{3,24}$/.test(query))error="Enter an exact username using 3–24 letters, numbers or underscores.";
    else{
      const {data,error:rpcError}=await supabase.rpc("find_conectida_member",{p_username:query});
      if(rpcError)error="Member search is being prepared. Please try again later.";
      else result=(data?.[0]??null) as Result|null;
    }
  }
  return <main style={shell}>
    <header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/connections" style={nav}>Connections</Link></header>
    <section style={content}>
      <Link href="/home" style={nav}>← Back to home</Link><small style={eyebrow}>YOUR NETWORK</small><h1 style={heading}>Find a member</h1>
      <p style={muted}>Search by exact username only. Conectida does not expose a public member directory.</p>
      <form style={form} action="/search" method="get"><input name="username" defaultValue={query} placeholder="Enter exact username" maxLength={24} style={input}/><button style={button}>Search</button></form>
      {error?<p role="alert" style={muted}>{error}</p>:null}
      {query&&!error&&!result?<section style={card}><strong>No eligible member found.</strong><p style={muted}>Check the exact username. Members who have blocked you or whom you have blocked are not shown.</p></section>:null}
      {result?<section style={card}><div style={avatar}>{(result.display_name||result.username).slice(0,1).toUpperCase()}</div><strong>{result.display_name}</strong><small style={muted}>@{result.username} · {result.account_type}</small><p style={muted}>{result.connection_status==="connected"?"You are connected.":result.connection_status==="pending_sent"?"Your request is pending.":result.connection_status==="pending_received"?"This member has requested to connect with you.":"This person is not yet in your network."}</p>{result.connection_status==="connected"?<Link href={`/u/${result.username}`} style={buttonLink}>View profile</Link>:result.connection_status==="pending_sent"?<span style={muted}>Connection request pending</span>:result.connection_status==="pending_received"?<Link href="/connections" style={buttonLink}>Review request</Link>:<SearchMemberAction username={result.username} currentUserId={currentUserId}/>}</section>:null}
    </section>
  </main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 max(20px,calc((100% - 900px)/2))",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const nav:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700};
const content:React.CSSProperties={width:"min(680px,calc(100% - 32px))",margin:"36px auto",display:"grid",gap:13};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:1.3,fontWeight:800,color:"#8879ce"};
const heading:React.CSSProperties={margin:0,fontSize:30,letterSpacing:-1};
const muted:React.CSSProperties={margin:0,fontSize:12,lineHeight:1.7,color:"#858d9e"};
const form:React.CSSProperties={display:"flex",gap:8};
const input:React.CSSProperties={flex:1,minWidth:0,padding:"12px 13px",border:"1px solid #e2e6ef",borderRadius:9,font:"inherit"};
const button:React.CSSProperties={padding:"11px 17px",border:0,borderRadius:8,background:"#705bd9",color:"#fff",fontWeight:700};
const card:React.CSSProperties={padding:20,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:10};
const avatar:React.CSSProperties={width:52,height:52,borderRadius:"50%",display:"grid",placeItems:"center",background:"#e9e5ff",color:"#705bd9",fontSize:21,fontWeight:800};
const buttonLink:React.CSSProperties={justifySelf:"start",padding:"10px 15px",borderRadius:8,background:"#705bd9",color:"#fff",textDecoration:"none",fontSize:12,fontWeight:700};
