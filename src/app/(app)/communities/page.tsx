import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CommunityActions from "./community-actions";

type Community = { id:string; name:string; slug:string; description:string; created_at:string };
type Membership = { community_id:string; role:string; status:string };

export default async function CommunitiesPage(){
 const supabase=await createClient();
 const {data:claims}=await supabase.auth.getClaims();
 if(!claims?.claims) redirect("/login");
 const userId=claims.claims.sub as string;
 const [{data:communities,error},{data:memberships}] = await Promise.all([
  supabase.from("communities").select("id,name,slug,description,created_at").order("created_at",{ascending:false}).limit(100),
  supabase.from("community_members").select("community_id,role,status").eq("user_id",userId)
 ]);
 const membershipByCommunity=new Map((memberships??[]).map((m:Membership)=>[m.community_id,m]));
 return <main style={shell}>
  <header style={topbar}><Link href="/home" style={brand}>conectida.</Link><nav><Link href="/events" style={nav}>Events</Link><Link href="/home" style={nav}>Home</Link></nav></header>
  <section style={content}>
   <small style={eyebrow}>YOUR INTERESTS, TOGETHER</small><h1 style={heading}>Communities</h1>
   <p style={muted}>Create private spaces around shared interests. Members join by invitation slug and the community owner approves every request. Communities are not listed publicly.</p>
   <CommunityActions currentUserId={userId}/>
   <section style={card}><h2 style={subheading}>Your communities</h2>
    {error?<p role="alert" style={muted}>Communities could not be loaded: {error.message}</p>:null}
    {!communities?.length?<p style={muted}>No communities are available to your account yet. Create one or enter a shared invite slug.</p>:null}
    {(communities as Community[]|null)?.map(c=>{
     const membership=membershipByCommunity.get(c.id);
     return <article key={c.id} style={item}>
      <div style={copy}><strong>{c.name}</strong><small>{c.description||"A private community on Conectida."}</small><code>Invite slug: {c.slug}</code></div>
      <span style={status}>{membership?.role==="owner"?"Owner":membership?.status==="active"?"Member":membership?.status==="pending"?"Request pending":"Invited"}</span>
     </article>;
    })}
   </section>
  </section>
 </main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 max(20px,calc((100% - 900px)/2))",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const nav:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700,marginLeft:18};
const content:React.CSSProperties={width:"min(760px,calc(100% - 32px))",margin:"34px auto",display:"grid",gap:15};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:1.3,fontWeight:800,color:"#8879ce"};
const heading:React.CSSProperties={margin:"-9px 0 0",fontSize:30};
const muted:React.CSSProperties={margin:0,fontSize:12,lineHeight:1.7,color:"#858d9e"};
const card:React.CSSProperties={padding:20,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:12};
const subheading:React.CSSProperties={margin:0,fontSize:16};
const item:React.CSSProperties={display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:"13px 0",borderTop:"1px solid #eef0f5"};
const copy:React.CSSProperties={display:"grid",gap:5,minWidth:0};
const status:React.CSSProperties={fontSize:10,fontWeight:800,color:"#705bd9",whiteSpace:"nowrap"};
