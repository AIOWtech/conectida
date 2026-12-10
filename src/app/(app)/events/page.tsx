import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import EventActions from "./event-actions";
type Community={id:string;name:string};
type Event={id:string;community_id:string;created_by:string;title:string;description:string;starts_at:string;ends_at:string|null;location_label:string};
type Rsvp={event_id:string;response:string};
export default async function EventsPage(){
 const supabase=await createClient();const {data:claims}=await supabase.auth.getClaims();if(!claims?.claims)redirect("/login");
 const userId=claims.claims.sub as string;
 const [{data:members},{data:ownRsvps}] = await Promise.all([
  supabase.from("community_members").select("community_id").eq("user_id",userId).eq("status","active"),
  supabase.from("community_event_rsvps").select("event_id,response").eq("user_id",userId)
 ]);
 const ids=(members??[]).map(m=>m.community_id);
 let communities:Community[]=[];let events:Event[]=[];let eventError:string|null=null;
 if(ids.length){
  const [communityResult,eventResult]=await Promise.all([
   supabase.from("communities").select("id,name").in("id",ids),
   supabase.from("community_events").select("id,community_id,created_by,title,description,starts_at,ends_at,location_label").in("community_id",ids).gte("starts_at",new Date().toISOString()).order("starts_at",{ascending:true}).limit(100)
  ]);
  communities=(communityResult.data??[]) as Community[];events=(eventResult.data??[]) as Event[];eventError=eventResult.error?.message??null;
 }
 const names=new Map(communities.map(c=>[c.id,c.name]));
 const rsvps=new Map(((ownRsvps??[]) as Rsvp[]).map(r=>[r.event_id,r.response]));
 return <main style={shell}><header style={topbar}><Link href="/home" style={brand}>conectida.</Link><Link href="/communities" style={nav}>Communities</Link></header><section style={content}>
  <small style={eyebrow}>WHAT IS HAPPENING</small><h1 style={heading}>Community events</h1><p style={muted}>Create meetups and online sessions inside communities you belong to. Event details are visible only to active community members.</p>
  <EventActions currentUserId={userId} communities={communities}/>
  <section style={card}><h2 style={subheading}>Upcoming events</h2>{eventError?<p style={muted}>Events could not be loaded: {eventError}</p>:null}
   {!events.length?<p style={muted}>No upcoming events in your communities yet.</p>:null}
   {events.map(e=><article key={e.id} style={eventCard}><div style={eventTop}><strong>{e.title}</strong><span>{names.get(e.community_id)||"Community"}</span></div><p style={muted}>{e.description}</p><small>{new Date(e.starts_at).toLocaleString()}{e.location_label ? " · "+e.location_label : ""}</small><EventActions eventId={e.id} currentUserId={userId} initialResponse={rsvps.get(e.id)??null}/></article>)}
  </section>
 </section></main>;
}
const shell:React.CSSProperties={minHeight:"100vh",background:"#f7f8fc",color:"#30384a"};
const topbar:React.CSSProperties={height:64,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 max(20px,calc((100% - 900px)/2))",background:"#fff",borderBottom:"1px solid #e8ebf2"};
const brand:React.CSSProperties={fontSize:21,fontWeight:900,color:"#30384a",textDecoration:"none"};
const nav:React.CSSProperties={fontSize:12,color:"#705bd9",textDecoration:"none",fontWeight:700};
const content:React.CSSProperties={width:"min(760px,calc(100% - 32px))",margin:"34px auto",display:"grid",gap:15};
const eyebrow:React.CSSProperties={fontSize:10,letterSpacing:1.3,fontWeight:800,color:"#8879ce"};
const heading:React.CSSProperties={margin:"-9px 0 0",fontSize:30};
const muted:React.CSSProperties={margin:0,fontSize:12,lineHeight:1.7,color:"#858d9e"};
const card:React.CSSProperties={padding:20,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:12};
const subheading:React.CSSProperties={margin:0,fontSize:16};
const eventCard:React.CSSProperties={display:"grid",gap:8,padding:"14px 0",borderTop:"1px solid #eef0f5"};
const eventTop:React.CSSProperties={display:"flex",justifyContent:"space-between",gap:10};
