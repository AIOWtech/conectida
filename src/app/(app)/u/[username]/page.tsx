import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import MemberSafetyActions from "../../member-safety-actions";

export default async function MemberProfilePage({params}:{params:Promise<{username:string}>}){
 const {username}=await params;const supabase=await createClient();
 const {data:claims}=await supabase.auth.getClaims();if(!claims?.claims)redirect("/login");
 const currentUserId=claims.claims.sub as string;
 const {data:profile}=await supabase.from("profiles").select("id,display_name,username,account_type,bio,avatar_url,headline,website_url,public_discoverable").eq("username",username.toLowerCase()).single();
 if(!profile)notFound();
 const isSelf=profile.id===currentUserId;
 const [{data:posts},{data:blocks},{data:relationship},{data:incomingRequest}]=await Promise.all([
  supabase.from("posts").select("id,body,created_at").eq("author_id",profile.id).order("created_at",{ascending:false}).limit(30),
  supabase.from("user_blocks").select("blocked_id").eq("blocker_id",currentUserId).eq("blocked_id",profile.id),
  supabase.from("connection_requests").select("id").eq("status","accepted").or(`and(requester_id.eq.${currentUserId},recipient_id.eq.${profile.id}),and(requester_id.eq.${profile.id},recipient_id.eq.${currentUserId})`).limit(1),
  supabase.from("connection_requests").select("id").eq("requester_id",profile.id).eq("recipient_id",currentUserId).eq("status","pending").limit(1)
 ]);
 const connected=isSelf||!!relationship?.length;
 return <main style={shell}>
  <header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/search" style={navLink}>Discover</Link></header>
  <section style={content}>
   <Link href="/search" style={back}>← Back to discovery</Link>
   <section style={card}>
    <div style={avatar}>{(profile.display_name||profile.username||"C").slice(0,1).toUpperCase()}</div>
    <h1 style={name}>{profile.display_name}</h1><p style={handle}>@{profile.username} · {profile.account_type}</p>
    {profile.headline?<p style={handle}>{profile.headline}</p>:null}
    <p style={bio}>{profile.bio||"This member hasn’t added an introduction yet."}</p>
    {profile.website_url?<a href={profile.website_url} target="_blank" rel="noreferrer" style={navLink}>{profile.website_url}</a>:null}
    {!isSelf?<span style={discoveryTag}>{profile.public_discoverable?"Discoverable profile":"Conectida member"}</span>:null}
    {!isSelf?<MemberSafetyActions currentUserId={currentUserId} targetUserId={profile.id} initiallyBlocked={!!blocks?.length}/>:null}
    {!connected?<p style={muted}>This member’s posts are private. Send a connection request and wait for approval to see their updates.</p>:null}
    {!isSelf&&!connected&&incomingRequest?.length?<Link href="/connections" style={button}>Review connection request</Link>:!isSelf&&!connected&&profile.public_discoverable?<Link href={`/search?q=${encodeURIComponent(profile.username)}`} style={button}>Send connection request</Link>:null}
   </section>
   <section style={card}><h2 style={subheading}>Posts</h2>
    {!connected?<p style={muted}>Posts are shared only with approved connections.</p>:!posts?.length?<p style={muted}>No posts yet.</p>:posts.map(post=><article key={post.id} style={postCard}>
     <p style={postBody}>{post.body}</p><time style={muted}>{new Date(post.created_at).toLocaleString()}</time>
    </article>)}
   </section>
  </section>
 </main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 max(20px,calc((100% - 1040px)/2))",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const navLink:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700};
const content:React.CSSProperties={width:"min(760px,calc(100% - 32px))",margin:"34px auto",display:"grid",gap:16};
const back:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none"};
const card:React.CSSProperties={padding:22,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:10};
const avatar:React.CSSProperties={width:62,height:62,borderRadius:"50%",display:"grid",placeItems:"center",background:"#e9e5ff",color:"#705bd9",fontSize:24,fontWeight:800};
const name:React.CSSProperties={margin:0,fontSize:22};
const handle:React.CSSProperties={margin:0,fontSize:11,color:"#969dad"};
const bio:React.CSSProperties={margin:"4px 0",fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap"};
const muted:React.CSSProperties={margin:0,fontSize:11,lineHeight:1.7,color:"#858d9e"};
const subheading:React.CSSProperties={margin:0,fontSize:16};
const postCard:React.CSSProperties={padding:"13px 0",borderTop:"1px solid #eef0f5",display:"grid",gap:8};
const postBody:React.CSSProperties={margin:0,fontSize:13,lineHeight:1.8,whiteSpace:"pre-wrap"};
const discoveryTag:React.CSSProperties={justifySelf:"start",padding:"5px 8px",borderRadius:20,background:"#edf8f2",color:"#4a9b70",fontSize:9,fontWeight:800};
const button:React.CSSProperties={justifySelf:"start",padding:"10px 14px",borderRadius:8,background:"#705bd9",color:"#fff",textDecoration:"none",fontSize:11,fontWeight:700};
