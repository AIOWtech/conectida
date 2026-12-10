"use client";
import {FormEvent,useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {useRouter} from "next/navigation";
type Community={id:string;name:string};
type Props={currentUserId:string;communities?:Community[];eventId?:string;initialResponse?:string|null};
export default function EventActions({currentUserId,communities,eventId,initialResponse}:Props){
 const router=useRouter();
 const [title,setTitle]=useState("");const [description,setDescription]=useState("");const [communityId,setCommunityId]=useState(communities?.[0]?.id??"");const [startsAt,setStartsAt]=useState("");const [location,setLocation]=useState("");
 const [response,setResponse]=useState(initialResponse??null);const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function create(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage("");try{
  const supabase=createClient();const {data:auth}=await supabase.auth.getUser();if(!auth.user||auth.user.id!==currentUserId)throw new Error("Your session expired.");
  const {error}=await supabase.from("community_events").insert({community_id:communityId,created_by:currentUserId,title:title.trim(),description:description.trim(),starts_at:new Date(startsAt).toISOString(),location_label:location.trim()});
  if(error)throw error;setTitle("");setDescription("");setStartsAt("");setLocation("");setMessage("Event created for your community.");router.refresh();
 }catch(e){setMessage(e instanceof Error?e.message:"Event could not be created.");}finally{setBusy(false);}}
 async function toggle(){if(!eventId)return;setBusy(true);setMessage("");try{
  const supabase=createClient();const {data:auth}=await supabase.auth.getUser();if(!auth.user||auth.user.id!==currentUserId)throw new Error("Your session expired.");
  if(response){const {error}=await supabase.from("community_event_rsvps").delete().eq("event_id",eventId).eq("user_id",currentUserId);if(error)throw error;setResponse(null);}
  else{const {error}=await supabase.from("community_event_rsvps").upsert({event_id:eventId,user_id:currentUserId,response:"going"},{onConflict:"event_id,user_id"});if(error)throw error;setResponse("going");}
 }catch(e){setMessage(e instanceof Error?e.message:"RSVP could not be updated.");}finally{setBusy(false);}}
 if(eventId)return <div style={row}><button type="button" onClick={toggle} disabled={busy}>{response?"✓ Going · Cancel":"I'm going"}</button>{message?<small role="alert">{message}</small>:null}</div>;
 if(!communities?.length)return <p style={note}>Join or create a community before creating an event.</p>;
 return <form onSubmit={create} style={form}><strong>Create a community event</strong>
  <select value={communityId} onChange={e=>setCommunityId(e.target.value)}>{communities.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
  <input value={title} onChange={e=>setTitle(e.target.value.slice(0,100))} maxLength={100} placeholder="Event title" required/>
  <textarea value={description} onChange={e=>setDescription(e.target.value.slice(0,2000))} maxLength={2000} rows={2} placeholder="Event details"/>
  <input type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} required/>
  <input value={location} onChange={e=>setLocation(e.target.value.slice(0,160))} maxLength={160} placeholder="Location or online meeting label"/>
  <button disabled={busy||!communityId||!startsAt||!title.trim()}>{busy?"Saving…":"Create event"}</button>{message?<small role="status">{message}</small>:null}
 </form>;
}
const form:React.CSSProperties={padding:18,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:9};
const row:React.CSSProperties={display:"flex",alignItems:"center",gap:10};
const note:React.CSSProperties={margin:0,fontSize:12,color:"#858d9e"};
