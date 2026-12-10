"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = { currentUserId: string; targetUserId?: string; targetPostId?: string; initiallyBlocked?: boolean };
export default function MemberSafetyActions({currentUserId,targetUserId,targetPostId,initiallyBlocked=false}:Props) {
  const router=useRouter();
  const [blocked,setBlocked]=useState(initiallyBlocked);
  const [busy,setBusy]=useState(false);
  const [showReport,setShowReport]=useState(false);
  const [reason,setReason]=useState("other");
  const [details,setDetails]=useState("");
  const [message,setMessage]=useState("");
  async function toggleBlock() {
    if(!targetUserId || targetUserId===currentUserId) return;
    setBusy(true); setMessage("");
    try {
      const supabase=createClient();
      const {data}=await supabase.auth.getUser();
      if(!data.user || data.user.id!==currentUserId) throw new Error("Your session expired.");
      if(blocked) {
        const {error}=await supabase.from("user_blocks").delete().eq("blocker_id",currentUserId).eq("blocked_id",targetUserId);
        if(error) throw error;
        setBlocked(false); setMessage("Member unblocked.");
      } else {
        const {error}=await supabase.from("user_blocks").insert({blocker_id:currentUserId,blocked_id:targetUserId});
        if(error) throw error;
        setBlocked(true); setMessage("Member blocked. Their access to your profile and posts is restricted, and your connection was removed.");
      }
      router.refresh();
    } catch(error) { setMessage(error instanceof Error?error.message:"This action could not be completed."); }
    finally { setBusy(false); }
  }
  async function submitReport() {
    setBusy(true); setMessage("");
    try {
      const supabase=createClient();
      const {data}=await supabase.auth.getUser();
      if(!data.user || data.user.id!==currentUserId) throw new Error("Your session expired.");
      const payload={reporter_id:currentUserId,target_user_id:targetPostId?null:(targetUserId??null),target_post_id:targetPostId??null,reason,details:details.trim()};
      const {error}=await supabase.from("member_reports").insert(payload);
      if(error) throw error;
      setShowReport(false); setDetails(""); setMessage("Report submitted privately. Thank you for helping keep Conectida safer.");
    } catch(error) { setMessage(error instanceof Error?error.message:"Report could not be submitted."); }
    finally { setBusy(false); }
  }
  return <div style={{display:"flex",flexWrap:"wrap",gap:8,alignItems:"center"}}>
    {targetUserId && targetUserId!==currentUserId && <button type="button" disabled={busy} onClick={toggleBlock} style={subtleButton}>{busy?"Please wait…":blocked?"Unblock":"Block"}</button>}
    <button type="button" disabled={busy} onClick={()=>setShowReport(v=>!v)} style={subtleButton}>Report</button>
    {showReport && <div style={{width:"100%",display:"grid",gap:8,padding:12,border:"1px solid #e5e8ef",borderRadius:9,background:"#fafbfe"}}>
      <label style={{fontSize:12}}>Reason
        <select value={reason} onChange={e=>setReason(e.target.value)} style={{...fieldStyle,marginTop:5}}>
          <option value="spam">Spam</option><option value="harassment">Harassment or bullying</option><option value="hate">Hateful content</option><option value="impersonation">Impersonation</option><option value="unsafe_content">Unsafe content</option><option value="other">Something else</option>
        </select>
      </label>
      <label style={{fontSize:12}}>Additional context (optional)
        <textarea value={details} onChange={e=>setDetails(e.target.value)} maxLength={1000} rows={3} style={{...fieldStyle,marginTop:5}}/>
      </label>
      <div style={{display:"flex",gap:8}}><button type="button" disabled={busy} onClick={submitReport} style={primaryButton}>{busy?"Sending…":"Submit report"}</button><button type="button" onClick={()=>setShowReport(false)} style={subtleButton}>Cancel</button></div>
    </div>}
    {message && <p role="status" style={{width:"100%",fontSize:11,color:"#687185"}}>{message}</p>}
  </div>;
}
const fieldStyle:React.CSSProperties={width:"100%",padding:"9px 10px",border:"1px solid #e2e6ef",borderRadius:8,background:"#fff",color:"#30384a",font:"inherit"};
const subtleButton:React.CSSProperties={border:"1px solid #e1e5ed",borderRadius:7,padding:"7px 10px",background:"#fff",color:"#697386",fontSize:11,fontWeight:700,cursor:"pointer"};
const primaryButton:React.CSSProperties={border:0,borderRadius:7,padding:"8px 12px",background:"#705bd9",color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer"};
