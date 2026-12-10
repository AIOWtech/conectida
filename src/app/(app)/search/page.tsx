import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import SearchMemberAction from "./search-member-action";

type Result={id:string;username:string;display_name:string;account_type:string;headline:string;avatar_url:string|null;website_url:string;connection_status:string};
export default async function SearchPage({searchParams}:{searchParams:Promise<{q?:string}>}){
 const supabase=await createClient();const {data:claims}=await supabase.auth.getClaims();if(!claims?.claims)redirect("/login");
 const currentUserId=claims.claims.sub as string;const {q=""}=await searchParams;const query=q.trim().slice(0,40);
 let results:Result[]=[];let error="";
 if(query.length===1)error="Enter at least 2 characters to discover members.";
 else if(query.length>=2){
  const {data,error:rpcError}=await supabase.rpc("discover_conectida_members",{p_query:query});
  if(rpcError)error="Member discovery is temporarily unavailable. Please try again.";
  else results=(data??[]) as Result[];
 }
 return <main style={shell}>
  <header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/connections" style={nav}>Connections</Link></header>
  <section style={content}>
   <Link href="/home" style={nav}>← Back to home</Link><small style={eyebrow}>MEET YOUR NEXT CONNECTION</small><h1 style={heading}>Discover people</h1>
   <p style={muted}>Find members who have chosen to appear in discovery. Only their public profile details are shown here; posts and conversations remain private until access is approved.</p>
   <form style={form} action="/search" method="get"><input name="q" defaultValue={query} placeholder="Search names, usernames or interests" maxLength={40} minLength={2} style={input}/><button style={button}>Discover</button></form>
   {error?<p role="alert" style={muted}>{error}</p>:null}
   {query.length>=2&&!error&&!results.length?<section style={card}><strong>No discoverable members found.</strong><p style={muted}>Try another name or interest. Members who keep discovery off will not appear.</p></section>:null}
   {results.map(person=><article key={person.id} style={card}>
    <div style={personRow}><div style={avatar}>{(person.display_name||person.username).slice(0,1).toUpperCase()}</div><div style={{minWidth:0,flex:1}}><strong>{person.display_name}</strong><p style={handle}>@{person.username} · {person.account_type}</p>{person.headline?<p style={handle}>{person.headline}</p>:null}</div></div>
    <div style={actions}><Link href={`/u/${person.username}`} style={buttonLink}>View profile</Link>
     {person.connection_status==="connected"?<span style={muted}>Connected</span>:person.connection_status==="pending_sent"?<span style={muted}>Request pending</span>:person.connection_status==="pending_received"?<Link href="/connections" style={buttonLink}>Review request</Link>:<SearchMemberAction username={person.username} currentUserId={currentUserId}/>}
    </div>
   </article>)}
   {!query?<section style={card}><strong>Discoverable profiles</strong><p style={muted}>Search by a name, username or professional headline. Members control whether they appear here in Profile settings.</p></section>:null}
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
const button:React.CSSProperties={padding:"11px 17px",border:0,borderRadius:8,background:"#705bd9",color:"#fff",fontSize:12,fontWeight:700,textDecoration:"none",cursor:"pointer"};
const buttonLink:React.CSSProperties={...button,display:"inline-flex",alignItems:"center"};
const card:React.CSSProperties={padding:16,background:"#fff",border:"1px solid #e7eaf1",borderRadius:12,display:"grid",gap:12};
const personRow:React.CSSProperties={display:"flex",alignItems:"center",gap:12};
const avatar:React.CSSProperties={width:45,height:45,flex:"0 0 45px",borderRadius:"50%",display:"grid",placeItems:"center",background:"#e9e5ff",color:"#705bd9",fontSize:18,fontWeight:800};
const handle:React.CSSProperties={margin:"4px 0 0",fontSize:11,color:"#969dad"};
const actions:React.CSSProperties={display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"};
