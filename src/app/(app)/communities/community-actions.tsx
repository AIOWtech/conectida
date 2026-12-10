"use client";
import {FormEvent,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";

export default function CommunityActions({currentUserId}:{currentUserId:string}){
 const router=useRouter();
 const [name,setName]=useState("");const [description,setDescription]=useState("");const [slug,setSlug]=useState("");
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function create(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setMessage("");
  try{
   const supabase=createClient();const {data:auth}=await supabase.auth.getUser();
   if(!auth.user||auth.user.id!==currentUserId)throw new Error("Your session expired.");
   const cleanName=name.trim();const cleanSlug=cleanName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48);
   if(cleanSlug.length<3)throw new Error("Choose a community name with at least 3 letters or numbers.");
   const {error}=await supabase.from("communities").insert({name:cleanName,slug:cleanSlug,description:description.trim(),created_by:currentUserId});
   if(error)throw error;
   setName("");setDescription("");setMessage("Community created. You are its owner.");
   router.refresh();
  }catch(e){setMessage(e instanceof Error?e.message:"Community could not be created.");}
  finally{setBusy(false);}
 }
 async function join(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setMessage("");
  try{
   const supabase=createClient();const {data:auth}=await supabase.auth.getUser();
   if(!auth.user||auth.user.id!==currentUserId)throw new Error("Your session expired.");
   const {error}=await supabase.rpc("request_community_join",{p_slug:slug.trim().toLowerCase()});
   if(error)throw error;
   setSlug("");setMessage("Join request submitted. The community owner must approve it.");
   router.refresh();
  }catch(e){setMessage(e instanceof Error?e.message:"Join request could not be submitted.");}
  finally{setBusy(false);}
 }
 return <section style={wrap}>
  <form onSubmit={create} style={form}><strong>Create a private community</strong>
   <input value={name} onChange={e=>setName(e.target.value.slice(0,70))} maxLength={70} placeholder="Community name" required/>
   <textarea value={description} onChange={e=>setDescription(e.target.value.slice(0,1000))} maxLength={1000} rows={2} placeholder="What brings this community together?"/>
   <button disabled={busy||name.trim().length<3}>{busy?"Working…":"Create community"}</button>
  </form>
  <form onSubmit={join} style={form}><strong>Join with an invite slug</strong>
   <input value={slug} onChange={e=>setSlug(e.target.value.slice(0,48))} maxLength={48} placeholder="Enter the exact invite slug" required/>
   <button disabled={busy||!slug.trim()}>{busy?"Working…":"Request to join"}</button>
  </form>
  {message?<p role="status" style={notice}>{message}</p>:null}
 </section>;
}
const wrap:React.CSSProperties={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:12};
const form:React.CSSProperties={padding:18,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:10};
const input:React.CSSProperties={width:"100%",padding:11,border:"1px solid #e2e6ef",borderRadius:8,font:"inherit",fontSize:12};
const button:React.CSSProperties={justifySelf:"start",padding:"10px 14px",border:0,borderRadius:8,background:"#705bd9",color:"#fff",fontWeight:700,cursor:"pointer"};
const notice:React.CSSProperties={gridColumn:"1/-1",margin:0,fontSize:12,color:"#705bd9"};
