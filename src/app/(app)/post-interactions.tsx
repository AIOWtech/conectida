"use client";

import {FormEvent,useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";

type Props={postId:string;currentUserId:string};
type CommentRow={id:string;author_id:string;body:string;created_at:string};
type PollState={id:string;question:string;closes_at:string|null;options:{id:string;label:string;votes:number}[];myVote:string|null};
export default function PostInteractions({postId,currentUserId}:Props){
 const [reaction,setReaction]=useState<string|null>(null);const [reactionCount,setReactionCount]=useState(0);
 const [comments,setComments]=useState<CommentRow[]>([]);const [saved,setSaved]=useState(false);
 const [draft,setDraft]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const [reposted,setReposted]=useState(false);const [repostCount,setRepostCount]=useState(0);const [poll,setPoll]=useState<PollState|null>(null);
 useEffect(()=>{
  let active=true;const supabase=createClient();
  void Promise.all([
   supabase.from("post_reactions").select("user_id,reaction").eq("post_id",postId),
   supabase.from("post_comments").select("id,author_id,body,created_at").eq("post_id",postId).order("created_at",{ascending:true}).limit(30),
   supabase.from("saved_posts").select("post_id").eq("post_id",postId).eq("user_id",currentUserId).maybeSingle(),
   supabase.from("post_reposts").select("user_id").eq("post_id",postId),
   supabase.from("post_polls").select("id,question,closes_at").eq("post_id",postId).maybeSingle()
  ]).then(async ([r,c,s,reposts,p])=>{
   if(!active)return;
   if(!r.error){setReaction(r.data?.find(x=>x.user_id===currentUserId)?.reaction??null);setReactionCount(r.data?.length??0);}
   if(!c.error)setComments((c.data??[]) as CommentRow[]);
   if(!s.error)setSaved(!!s.data);
   if(!reposts.error){setReposted(!!reposts.data?.some(x=>x.user_id===currentUserId));setRepostCount(reposts.data?.length??0);}
   if(p.data&&!p.error){
    const [{data:options,error:optionError},{data:votes,error:voteError}]=await Promise.all([
     supabase.from("post_poll_options").select("id,label").eq("poll_id",p.data.id),
     supabase.from("post_poll_votes").select("option_id,user_id").eq("poll_id",p.data.id)
    ]);
    if(active&&!optionError&&!voteError){
     setPoll({id:p.data.id,question:p.data.question,closes_at:p.data.closes_at,options:(options??[]).map(o=>({id:o.id,label:o.label,votes:(votes??[]).filter(v=>v.option_id===o.id).length})),myVote:(votes??[]).find(v=>v.user_id===currentUserId)?.option_id??null});
    }
   }
  });
  return ()=>{active=false;};
 },[postId,currentUserId]);
 async function setReactionKind(kind:string){setError("");setBusy(true);try{const supabase=createClient();if(reaction===kind){const {error}=await supabase.from("post_reactions").delete().eq("post_id",postId).eq("user_id",currentUserId);if(error)throw error;setReaction(null);setReactionCount(n=>Math.max(0,n-1));}else{const {error}=await supabase.from("post_reactions").upsert({post_id:postId,user_id:currentUserId,reaction:kind},{onConflict:"post_id,user_id"});if(error)throw error;if(!reaction)setReactionCount(n=>n+1);setReaction(kind);}}catch(e){setError(e instanceof Error?e.message:"Reaction could not be updated.");}finally{setBusy(false);}}
 async function toggleSaved(){setError("");setBusy(true);try{const supabase=createClient();if(saved){const {error}=await supabase.from("saved_posts").delete().eq("post_id",postId).eq("user_id",currentUserId);if(error)throw error;setSaved(false);}else{const {error}=await supabase.from("saved_posts").insert({post_id:postId,user_id:currentUserId});if(error)throw error;setSaved(true);}}catch(e){setError(e instanceof Error?e.message:"Save could not be updated.");}finally{setBusy(false);}}
 async function toggleRepost(){setError("");setBusy(true);try{const supabase=createClient();if(reposted){const {error}=await supabase.from("post_reposts").delete().eq("post_id",postId).eq("user_id",currentUserId);if(error)throw error;setReposted(false);setRepostCount(n=>Math.max(0,n-1));}else{const {error}=await supabase.from("post_reposts").insert({post_id:postId,user_id:currentUserId});if(error)throw error;setReposted(true);setRepostCount(n=>n+1);}}catch(e){setError(e instanceof Error?e.message:"Repost could not be updated.");}finally{setBusy(false);}}
 async function vote(optionId:string){if(!poll||poll.myVote||poll.closes_at&&new Date(poll.closes_at)<=new Date())return;setError("");setBusy(true);try{const supabase=createClient();const {error}=await supabase.from("post_poll_votes").insert({poll_id:poll.id,option_id:optionId,user_id:currentUserId});if(error)throw error;setPoll(p=>p?{...p,myVote:optionId,options:p.options.map(o=>({...o,votes:o.votes+(o.id===optionId?1:0)}))}:p);}catch(e){setError(e instanceof Error?e.message:"Your vote could not be saved.");}finally{setBusy(false);}}
 async function addComment(event:FormEvent<HTMLFormElement>){event.preventDefault();const clean=draft.trim();if(!clean)return;setBusy(true);setError("");try{const supabase=createClient();const {data,error}=await supabase.from("post_comments").insert({post_id:postId,author_id:currentUserId,body:clean}).select("id,author_id,body,created_at").single();if(error)throw error;setComments(rows=>[...rows,data as CommentRow]);setDraft("");}catch(e){setError(e instanceof Error?e.message:"Comment could not be added.");}finally{setBusy(false);}}
 async function deleteComment(id:string){setError("");const supabase=createClient();const {error}=await supabase.from("post_comments").delete().eq("id",id).eq("author_id",currentUserId);if(error){setError(error.message);return;}setComments(rows=>rows.filter(row=>row.id!==id));}
 const pollClosed=poll?.closes_at?new Date(poll.closes_at)<=new Date():false;
 return <div className="post-interactions">
  {poll?<section className="post-poll"><strong>{poll.question}</strong>{poll.options.map(option=>{const total=poll.options.reduce((n,o)=>n+o.votes,0);const percent=total?Math.round(option.votes/total*100):0;return <button type="button" key={option.id} disabled={busy||!!poll.myVote||pollClosed} onClick={()=>vote(option.id)} className="post-poll-option" aria-pressed={poll.myVote===option.id}><span>{option.label}</span>{poll.myVote||pollClosed?<span>{percent}% · {option.votes}</span>:null}{poll.myVote||pollClosed?<i style={{width:percent+"%"}}/>:null}</button>;})}<small>{pollClosed?"Poll closed":poll.myVote?"Your vote is recorded":"Choose one option · one vote per member"}</small></section>:null}
  <div className="post-interaction-actions">
   <button type="button" onClick={()=>setReactionKind("like")} disabled={busy} aria-pressed={reaction==="like"}>♡ Like</button>
   <button type="button" onClick={()=>setReactionKind("support")} disabled={busy} aria-pressed={reaction==="support"}>✦ Support</button>
   <button type="button" onClick={()=>setReactionKind("insightful")} disabled={busy} aria-pressed={reaction==="insightful"}>◎ Insightful</button>
   <small>{reactionCount} reactions</small>
   <button type="button" onClick={toggleRepost} disabled={busy} aria-pressed={reposted}>{reposted?"↻ Reposted":"↻ Repost"} <small>{repostCount}</small></button>
   <button type="button" onClick={toggleSaved} disabled={busy} aria-pressed={saved}>{saved?"✓ Saved":"☆ Save"}</button>
   <span className="post-comment-count">{comments.length} comments</span>
  </div>
  <div className="post-comments">{comments.map(comment=><div className="post-comment" key={comment.id}><p>{comment.body}</p>{comment.author_id===currentUserId?<button type="button" onClick={()=>deleteComment(comment.id)}>Delete</button>:null}</div>)}
   <form onSubmit={addComment} className="post-comment-form"><input value={draft} onChange={e=>setDraft(e.target.value.slice(0,1200))} maxLength={1200} placeholder="Write a comment…" aria-label="Write a comment"/><button type="submit" disabled={busy||!draft.trim()}>Comment</button></form>
  </div>
  {error?<p role="alert" className="social-message">{error}</p>:null}
 </div>;
}
