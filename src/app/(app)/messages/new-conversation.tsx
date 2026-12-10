"use client";
import {FormEvent,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
export default function NewConversation({currentUserId}:{currentUserId:string}){
 const router=useRouter();const [username,setUsername]=useState("");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function start(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage("");
  try{const supabase=createClient();const {data:auth}=await supabase.auth.getUser();if(!auth.user||auth.user.id!==currentUserId)throw new Error("Your session expired. Sign in again.");
   const clean=username.trim().replace(/^@/,"").toLowerCase();const {data,error}=await supabase.rpc("find_conectida_member",{p_username:clean});if(error)throw error;
   const member=data?.[0];if(!member)throw new Error("No eligible member found for that exact username.");
   if(member.connection_status!=="connected")throw new Error("You can message accepted connections only. Send or accept a connection request first.");
   const {data:conversationId,error:createError}=await supabase.rpc("create_conectida_conversation",{p_other_user:member.id});if(createError)throw createError;
   router.push(`/messages/${conversationId}`);
  }catch(e){setMessage(e instanceof Error?e.message:"Conversation could not be started.");}finally{setBusy(false);}
 }
 return <form onSubmit={start} style={form}><label style={{fontSize:13,fontWeight:700}}>Start a conversation by exact username<input value={username} onChange={e=>setUsername(e.target.value)} maxLength={24} placeholder="@username" autoComplete="off" style={input}/></label><button disabled={busy||!username.trim()} style={button}>{busy?"Opening…":"Start conversation"}</button>{message?<p role="alert" style={error}>{message}</p>:null}</form>;
}
const form:React.CSSProperties={padding:20,background:"#fff",border:"1px solid #e7eaf1",borderRadius:13,display:"grid",gap:12};
const input:React.CSSProperties={display:"block",width:"100%",marginTop:7,padding:"12px 13px",border:"1px solid #e2e6ef",borderRadius:9,font:"inherit"};
const button:React.CSSProperties={justifySelf:"start",padding:"11px 16px",border:0,borderRadius:8,background:"#705bd9",color:"#fff",fontWeight:700};
const error:React.CSSProperties={margin:0,color:"#b04b59",fontSize:12,lineHeight:1.6};
