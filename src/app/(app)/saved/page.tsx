import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
type SavedPostRecord={created_at:string;posts:{id:string;body:string;author_id:string;created_at:string}[]};
export default async function SavedPostsPage(){
 const supabase=await createClient();const {data:claims}=await supabase.auth.getClaims();if(!claims?.claims)redirect("/login");
 const userId=claims.claims.sub as string;
 const {data:saveData,error}=await supabase.from("saved_posts").select("created_at,posts(id,body,author_id,created_at)").eq("user_id",userId).order("created_at",{ascending:false}).limit(50);
 const saves=(saveData??[]) as SavedPostRecord[];
 return <main style={{minHeight:"100vh",background:"#f7f8fc",color:"#30384a"}}><header style={{height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 24px",background:"#fff",borderBottom:"1px solid #e8ebf2"}}><Link href="/home" style={{fontWeight:900,color:"#30384a",textDecoration:"none"}}>conectida.</Link><Link href="/home" style={{color:"#705bd9",textDecoration:"none"}}>Back home</Link></header><section style={{width:"min(720px,calc(100% - 32px))",margin:"36px auto",display:"grid",gap:14}}><small style={{letterSpacing:1.2,color:"#8879ce",fontWeight:800}}>YOUR COLLECTION</small><h1 style={{margin:0}}>Saved posts</h1><p style={{margin:0,color:"#858d9e",fontSize:13}}>Only you can see the posts you save.</p>{error?<p role="alert">{error.message}</p>:null}{!saves.length?<section style={card}>No saved posts yet. Use Save on a post to keep it here.</section>:saves.map((save)=><article key={save.posts?.[0]?.id??save.created_at} style={card}><p style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{save.posts?.[0]?.body??"This post is no longer available."}</p><small style={{color:"#858d9e"}}>Saved {new Date(save.created_at).toLocaleString()}</small></article>)}</section></main>;
}
const card:React.CSSProperties={padding:20,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13};
