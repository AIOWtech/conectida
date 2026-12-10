"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/lib/supabase/client";
export default function SearchMemberAction({username,currentUserId}:{username:string;currentUserId:string}){
 const router=useRouter();const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 async function request(){setBusy(true);setMessage("");try{const supabase=createClient();const {data}=await supabase.auth.getUser();if(!data.user||data.user.id!==currentUserId)throw new Error("Your session expired. Sign in again.");const {error}=await supabase.rpc("request_connection_by_username",{target_username:username});if(error)throw error;setMessage("If the member is eligible, your connection request has been sent.");router.refresh();}catch(e){setMessage(e instanceof Error?e.message:"Request could not be sent.");}finally{setBusy(false);}}
 return <div style={{display:"grid",gap:8}}><button type="button" onClick={request} disabled={busy} style={button}>{busy?"Sending…":"Send connection request"}</button>{message?<small role="status" style={{color:"#77739a"}}>{message}</small>:null}</div>;
}
const button:React.CSSProperties={justifySelf:"start",padding:"10px 15px",border:0,borderRadius:8,background:"#705bd9",color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"};
