import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ProfileEditor from "../profile-editor";

export default async function ProfilePage() {
  const supabase=await createClient();
  const {data:claims}=await supabase.auth.getClaims();
  if(!claims?.claims) redirect("/login");
  const userId=claims.claims.sub as string;
  const {data:profile,error}=await supabase.from("profiles").select("id,display_name,username,account_type,bio,avatar_url,headline,website_url,public_discoverable,onboarding_completed").eq("id",userId).single();
  if(error || !profile?.onboarding_completed) redirect("/onboarding");
  const {count}=await supabase.from("posts").select("id",{count:"exact",head:true}).eq("author_id",userId);
  return <main style={shell}>
    <header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/connections" style={navLink}>Connections</Link></header>
    <section style={content}>
      <Link href="/home" style={back}>← Back to home</Link>
      <div style={eyebrow}>YOUR ACCOUNT</div><h1 style={heading}>Your profile</h1>
      <p style={muted}>Your profile can appear in member discovery if you enable it below. Your posts remain visible only to approved connections.</p>
      <section style={card}>
        <div style={avatar}>{(profile.display_name||profile.username||"C").slice(0,1).toUpperCase()}</div>
        <h2 style={name}>{profile.display_name}</h2><p style={handle}>@{profile.username} · {profile.account_type}</p>{profile.headline?<p style={handle}>{profile.headline}</p>:null}
        <p style={bio}>{profile.bio || "Add a short introduction to tell your connections about yourself."}</p>{profile.website_url?<a href={profile.website_url} target="_blank" rel="noreferrer" style={navLink}>{profile.website_url}</a>:null}
        <p style={muted}>{count??0} posts</p>
      </section>
      <section id="edit-profile" style={card}><h2 style={subheading}>Edit profile</h2><ProfileEditor userId={userId} displayName={profile.display_name} bio={profile.bio??""} accountType={profile.account_type} headline={profile.headline??""} websiteUrl={profile.website_url??""} publicDiscoverable={profile.public_discoverable??false}/></section>
    </section>
  </main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 max(20px,calc((100% - 1040px)/2))",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const navLink:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700};
const content:React.CSSProperties={width:"min(760px,calc(100% - 32px))",margin:"34px auto",display:"grid",gap:16};
const back:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none"};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:1.3,fontWeight:800,color:"#8879ce"};
const heading:React.CSSProperties={margin:"-9px 0 0",fontSize:30,letterSpacing:-1.1};
const muted:React.CSSProperties={margin:0,fontSize:12,lineHeight:1.7,color:"#858d9e"};
const card:React.CSSProperties={padding:22,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:10};
const avatar:React.CSSProperties={width:62,height:62,borderRadius:"50%",display:"grid",placeItems:"center",background:"#e9e5ff",color:"#705bd9",fontSize:24,fontWeight:800};
const name:React.CSSProperties={margin:0,fontSize:20};
const handle:React.CSSProperties={margin:0,fontSize:11,color:"#969dad"};
const bio:React.CSSProperties={margin:"4px 0",fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap"};
const subheading:React.CSSProperties={margin:"0 0 6px",fontSize:16};
