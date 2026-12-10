"use client";
import {FormEvent,useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Message={id:string;sender_id:string;body:string;created_at:string;read_at:string|null};
export default function MessageThread({conversationId,currentUserId,initialMessages}:{conversationId:string;currentUserId:string;initialMessages:Message[]}){
 const [messages,setMessages]=useState(initialMessages);const [body,setBody]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 useEffect(()=>{const unread=initialMessages.filter(message=>message.sender_id!==currentUserId&&!message.read_at).map(message=>message.id);if(!unread.length)return;const supabase=createClient();void supabase.from("messages").update({read_at:new Date().toISOString()}).in("id",unread);},[initialMessages,currentUserId]);
 useEffect(()=>{const supabase=createClient();const channel=supabase.channel("conectida-messages-"+conversationId).on("postgres_changes",{event:"INSERT",schema:"public",table:"messages",filter:"conversation_id=eq."+conversationId},payload=>{const incoming=payload.new as Message;setMessages(rows=>rows.some(row=>row.id===incoming.id)?rows:[...rows,{...incoming,read_at:null}]);if(incoming.sender_id!==currentUserId){void createClient().from("messages").update({read_at:new Date().toISOString()}).eq("id",incoming.id);}}).subscribe();return()=>{void supabase.removeChannel(channel);};},[conversationId]);
 async function send(event:FormEvent<HTMLFormElement>){event.preventDefault();const clean=body.trim();if(!clean||clean.length>4000)return;setBusy(true);setError("");
  try{const supabase=createClient();const {data:auth}=await supabase.auth.getUser();if(!auth.user||auth.user.id!==currentUserId)throw new Error("Your session expired. Sign in again.");const {data,error}=await supabase.from("messages").insert({conversation_id:conversationId,sender_id:currentUserId,body:clean}).select("id,sender_id,body,created_at,read_at").single();if(error)throw error;setMessages(rows=>[...rows,data as Message]);setBody("");}
  catch(e){setError(e instanceof Error?e.message:"Message could not be sent.");}finally{setBusy(false);}
 }
 return <section style={panel}><div style={list}>{messages.map(message=><article key={message.id} style={{...bubble,marginLeft:message.sender_id===currentUserId?"auto":0,background:message.sender_id===currentUserId?"#eeeaff":"#f6f7fa"}}><p style={{margin:0,whiteSpace:"pre-wrap",lineHeight:1.6}}>{message.body}</p><time style={time}>{new Date(message.created_at).toLocaleString()}{message.sender_id===currentUserId&&message.read_at?" · Seen":""}</time></article>)}{!messages.length?<p style={time}>No messages yet. Start the conversation.</p>:null}</div><form onSubmit={send} style={form}><textarea value={body} onChange={e=>setBody(e.target.value.slice(0,4000))} maxLength={4000} rows={3} placeholder="Write a private message…" style={textarea}/><button disabled={busy||!body.trim()} style={button}>{busy?"Sending…":"Send message"}</button></form>{error?<p role="alert" style={{color:"#b04b59",fontSize:12}}>{error}</p>:null}</section>;
}
const panel:React.CSSProperties={padding:18,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:14};
const list:React.CSSProperties={display:"grid",gap:10,minHeight:120,maxHeight:520,overflowY:"auto"};
const bubble:React.CSSProperties={maxWidth:"85%",padding:"11px 13px",borderRadius:12,fontSize:13};
const time:React.CSSProperties={display:"block",marginTop:6,fontSize:10,color:"#8b93a4"};
const form:React.CSSProperties={display:"grid",gap:8,borderTop:"1px solid #eef0f5",paddingTop:12};
const textarea:React.CSSProperties={width:"100%",padding:12,border:"1px solid #e2e6ef",borderRadius:9,font:"inherit",resize:"vertical"};
const button:React.CSSProperties={justifySelf:"end",padding:"10px 15px",border:0,borderRadius:8,background:"#705bd9",color:"#fff",fontWeight:700};
