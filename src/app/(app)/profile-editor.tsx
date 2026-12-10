"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = { userId: string; displayName: string; bio: string; accountType: string; headline: string; websiteUrl: string; publicDiscoverable: boolean };
export default function ProfileEditor({ userId, displayName: initialName, bio: initialBio, accountType: initialType, headline: initialHeadline, websiteUrl: initialWebsite, publicDiscoverable: initialDiscoverable }: Props) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialName);
  const [bio, setBio] = useState(initialBio);
  const [accountType, setAccountType] = useState(initialType);
  const [headline, setHeadline] = useState(initialHeadline);
  const [websiteUrl, setWebsiteUrl] = useState(initialWebsite);
  const [publicDiscoverable, setPublicDiscoverable] = useState(initialDiscoverable);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || auth.user.id !== userId) throw new Error("Your session expired. Sign in again.");
      const cleanName = displayName.trim();
      if (cleanName.length < 2 || cleanName.length > 60) throw new Error("Display name must be 2–60 characters.");
      const cleanWebsite = websiteUrl.trim();
      if (cleanWebsite && (!cleanWebsite.startsWith("https://") || cleanWebsite.length > 250)) throw new Error("Website links must start with https:// and be under 250 characters.");
      const { error } = await supabase.from("profiles").update({ display_name: cleanName, bio: bio.trim(), account_type: accountType, headline: headline.trim(), website_url: cleanWebsite, public_discoverable: publicDiscoverable }).eq("id", userId);
      if (error) throw error;
      setMessage("Profile updated.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Profile could not be saved."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={save} style={{display:"grid",gap:14,maxWidth:680}}>
    <label style={{display:"grid",gap:6,fontSize:13}}>Display name
      <input value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={60} required style={fieldStyle}/>
    </label>
    <label style={{display:"grid",gap:6,fontSize:13}}>Professional headline
      <input value={headline} onChange={e=>setHeadline(e.target.value.slice(0,120))} maxLength={120} placeholder="Your role, focus or organisation" style={fieldStyle}/>
    </label>
    <label style={{display:"grid",gap:6,fontSize:13}}>Website
      <input type="url" value={websiteUrl} onChange={e=>setWebsiteUrl(e.target.value.slice(0,250))} maxLength={250} placeholder="https://example.com" style={fieldStyle}/>
    </label>
    <label style={{display:"flex",alignItems:"flex-start",gap:10,padding:13,border:"1px solid #e2e6ef",borderRadius:9,background:"#fafaff",fontSize:12,lineHeight:1.6}}>
      <input type="checkbox" checked={publicDiscoverable} onChange={e=>setPublicDiscoverable(e.target.checked)} style={{marginTop:3}}/>
      <span><strong>Appear in member discovery</strong><br/><small style={{color:"#858d9e"}}>When enabled, signed-in Conectida members can find your name, username, account type, headline and profile link. Your posts, messages and connections stay private. You can turn this off anytime.</small></span>
    </label>
    <label style={{display:"grid",gap:6,fontSize:13}}>About you
      <textarea value={bio} onChange={e=>setBio(e.target.value)} maxLength={500} rows={4} placeholder="A short introduction (up to 500 characters)" style={{...fieldStyle,resize:"vertical"}}/>
      <small style={{color:"#8b93a4"}}>{bio.length}/500 characters</small>
    </label>
    <label style={{display:"grid",gap:6,fontSize:13}}>Account type
      <select value={accountType} onChange={e=>setAccountType(e.target.value)} style={fieldStyle}>
        <option value="personal">Personal</option><option value="creator">Creator</option><option value="organisation">Organisation</option>
      </select>
    </label>
    <button disabled={busy} style={primaryButton}>{busy ? "Saving…" : "Save profile"}</button>
    {message && <p role="status" style={{fontSize:12,color:message==="Profile updated."?"#36845e":"#b04b59"}}>{message}</p>}
  </form>;
}
const fieldStyle: React.CSSProperties = {width:"100%",padding:"12px 13px",border:"1px solid #e2e6ef",borderRadius:9,background:"#fff",color:"#30384a",font:"inherit"};
const primaryButton: React.CSSProperties = {justifySelf:"start",border:0,borderRadius:8,padding:"11px 17px",background:"#705bd9",color:"#fff",fontWeight:700,cursor:"pointer"};
