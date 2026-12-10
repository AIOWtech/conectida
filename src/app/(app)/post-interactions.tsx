"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = { postId: string; currentUserId: string };
type CommentRow = { id: string; author_id: string; body: string; created_at: string };
export default function PostInteractions({postId,currentUserId}:Props) {
  const [reaction,setReaction]=useState<string|null>(null);
  const [reactionCount,setReactionCount]=useState(0);
  const [comments,setComments]=useState<CommentRow[]>([]);
  const [saved,setSaved]=useState(false);
  const [draft,setDraft]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    const supabase=createClient();
    void Promise.all([
      supabase.from("post_reactions").select("user_id,reaction").eq("post_id",postId),
      supabase.from("post_comments").select("id,author_id,body,created_at").eq("post_id",postId).order("created_at",{ascending:true}).limit(30),
      supabase.from("saved_posts").select("post_id").eq("post_id",postId).eq("user_id",currentUserId).maybeSingle()
    ]).then(([r,c,s])=>{
      if(!active)return;
      if(!r.error){setReaction(r.data?.find(x=>x.user_id===currentUserId)?.reaction??null);setReactionCount(r.data?.length??0);}
      if(!c.error)setComments((c.data??[]) as CommentRow[]);
      if(!s.error)setSaved(!!s.data);
    });
    return ()=>{active=false;};
  },[postId,currentUserId]);
  async function toggleReaction(){
    setError("");setBusy(true);
    try{
      const supabase=createClient();
      if(reaction){const {error}=await supabase.from("post_reactions").delete().eq("post_id",postId).eq("user_id",currentUserId);if(error)throw error;setReaction(null);setReactionCount(n=>Math.max(0,n-1));}
      else{const {error}=await supabase.from("post_reactions").insert({post_id:postId,user_id:currentUserId,reaction:"like"});if(error)throw error;setReaction("like");setReactionCount(n=>n+1);}
    }catch(e){setError(e instanceof Error?e.message:"Reaction could not be updated.");}
    finally{setBusy(false);}
  }
  async function toggleSaved(){
    setError("");setBusy(true);
    try{
      const supabase=createClient();
      if(saved){const {error}=await supabase.from("saved_posts").delete().eq("post_id",postId).eq("user_id",currentUserId);if(error)throw error;setSaved(false);}
      else{const {error}=await supabase.from("saved_posts").insert({post_id:postId,user_id:currentUserId});if(error)throw error;setSaved(true);}
    }catch(e){setError(e instanceof Error?e.message:"Save could not be updated.");}
    finally{setBusy(false);}
  }
  async function addComment(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const clean=draft.trim();if(!clean)return;
    setBusy(true);setError("");
    try{
      const supabase=createClient();
      const {data,error}=await supabase.from("post_comments").insert({post_id:postId,author_id:currentUserId,body:clean}).select("id,author_id,body,created_at").single();
      if(error)throw error;
      setComments(rows=>[...rows,data as CommentRow]);setDraft("");
    }catch(e){setError(e instanceof Error?e.message:"Comment could not be added.");}
    finally{setBusy(false);}
  }
  async function deleteComment(id:string){
    setError("");
    const supabase=createClient();
    const {error}=await supabase.from("post_comments").delete().eq("id",id).eq("author_id",currentUserId);
    if(error){setError(error.message);return;}
    setComments(rows=>rows.filter(row=>row.id!==id));
  }
  return <div className="post-interactions">
    <div className="post-interaction-actions">
      <button type="button" onClick={toggleReaction} disabled={busy} aria-pressed={!!reaction}>{reaction?"♥ Liked":"♡ Like"} <small>{reactionCount}</small></button>
      <button type="button" onClick={toggleSaved} disabled={busy} aria-pressed={saved}>{saved?"✓ Saved":"☆ Save"}</button>
      <span className="post-comment-count">{comments.length} comments</span>
    </div>
    <div className="post-comments">
      {comments.map(comment=><div className="post-comment" key={comment.id}><p>{comment.body}</p>{comment.author_id===currentUserId?<button type="button" onClick={()=>deleteComment(comment.id)}>Delete</button>:null}</div>)}
      <form onSubmit={addComment} className="post-comment-form">
        <input value={draft} onChange={e=>setDraft(e.target.value.slice(0,1200))} maxLength={1200} placeholder="Write a comment…" aria-label="Write a comment"/>
        <button type="submit" disabled={busy||!draft.trim()}>Comment</button>
      </form>
    </div>
    {error?<p role="alert" className="social-message">{error}</p>:null}
  </div>;
}
