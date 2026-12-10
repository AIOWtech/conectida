"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import MemberSafetyActions from "./member-safety-actions";
import PostInteractions from "./post-interactions";

export type PostRecord = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  author_name: string;
  author_username: string | null;
};

type PostsPanelProps = {
  posts: PostRecord[];
  currentUserId: string;
  loadError?: string | null;
  initialDraft?: string;
};

export default function PostsPanel({ posts, currentUserId, loadError, initialDraft = "" }: PostsPanelProps) {
  const router = useRouter();
  const [body, setBody] = useState(initialDraft);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptionsInput, setPollOptionsInput] = useState("");
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [draftBusy, setDraftBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const cleanBody = body.trim();
    if (!cleanBody || cleanBody.length > 3000) {
      setMessage("Write a post between 1 and 3,000 characters.");
      return;
    }

    const pollOptions = pollOptionsInput.split("\n").map((option) => option.trim()).filter(Boolean);
    if (pollQuestion.trim() && (pollOptions.length < 2 || pollOptions.length > 4)) {
      setMessage("A poll needs 2 to 4 non-empty options.");
      return;
    }
    if (editingPostId && pollQuestion.trim()) {
      setMessage("Finish editing this post before adding a poll.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData.user || userData.user.id !== currentUserId) {
        throw new Error("Your session has expired. Please sign in again.");
      }
      let createdPostId = editingPostId;
      if (editingPostId) {
        const { error } = await supabase.from("posts").update({ body: cleanBody }).eq("id", editingPostId).eq("author_id", currentUserId);
        if (error) throw error;
      } else {
        const { data: createdPost, error } = await supabase.from("posts").insert({ author_id: currentUserId, body: cleanBody }).select("id").single();
        if (error) throw error;
        createdPostId = createdPost.id;
        if (pollQuestion.trim()) {
          const { data: poll, error: pollError } = await supabase.from("post_polls").insert({ post_id: createdPostId, question: pollQuestion.trim() }).select("id").single();
          if (pollError) { await supabase.from("posts").delete().eq("id", createdPostId); throw pollError; }
          const { error: optionsError } = await supabase.from("post_poll_options").insert(pollOptions.map((label) => ({ poll_id: poll.id, label })));
          if (optionsError) { await supabase.from("posts").delete().eq("id", createdPostId); throw optionsError; }
        }
      }
      setBody("");
      setPollQuestion("");
      setPollOptionsInput("");
      setEditingPostId(null);
      await supabase.from("post_drafts").delete().eq("user_id", currentUserId);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Your post couldn't be published. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveDraft() {
    setDraftBusy(true); setMessage("");
    try {
      const supabase=createClient();
      const {data:auth}=await supabase.auth.getUser();
      if(!auth.user || auth.user.id!==currentUserId) throw new Error("Your session has expired.");
      const {error}=await supabase.from("post_drafts").upsert({user_id:currentUserId,body:body.trim()},{onConflict:"user_id"});
      if(error) throw error;
      setMessage("Draft saved privately.");
    } catch(error) { setMessage(error instanceof Error?error.message:"Draft could not be saved."); }
    finally { setDraftBusy(false); }
  }

  async function removePost(postId: string) {
    setMessage("");
    setDeletingId(postId);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("posts").delete().eq("id", postId).eq("author_id", currentUserId);
      if (error) throw error;
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "This post couldn't be deleted.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="social-panel" aria-label="Your network feed">
      <div className="social-panel-heading">
        <div>
          <div className="auth-kicker">YOUR SPACE</div>
          <h2>Your network feed</h2>
          <p>Share an update with your network. Only people you approve as connections can see your posts.</p>
        </div>
        <span className="timeline-count">{posts.length} {posts.length === 1 ? "post" : "posts"}</span>
      </div>

      <form id="create-post" className="post-composer" onSubmit={publish}>
        <label htmlFor="new-post">What would you like to share?</label>
        <textarea
          id="new-post"
          value={body}
          onChange={(event) => setBody(event.target.value.slice(0, 3000))}
          placeholder="Write something worth sharing…"
          rows={4}
          maxLength={3000}
          required
        />
        {!editingPostId ? <details className="poll-composer">
          <summary>Add a poll</summary>
          <input value={pollQuestion} onChange={(event) => setPollQuestion(event.target.value.slice(0, 180))} maxLength={180} placeholder="Ask a question (optional)" aria-label="Poll question" />
          <textarea value={pollOptionsInput} onChange={(event) => setPollOptionsInput(event.target.value.slice(0, 500))} rows={3} placeholder={"Option 1\\nOption 2\\nOption 3 (optional)\\nOption 4 (optional)"} aria-label="Poll options, one per line" />
          <small>Enter 2–4 options, one per line. Members who can see your post can vote once.</small>
        </details> : null}
        <div className="composer-footer">
          <span>{body.length}/3000</span>
          <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
            <button type="button" onClick={saveDraft} disabled={draftBusy || !body.trim()}>{draftBusy ? "Saving…" : "Save draft"}</button>
            {editingPostId ? <button type="button" onClick={()=>{setEditingPostId(null);setBody(initialDraft);}}>Cancel edit</button> : null}
            <button type="submit" disabled={busy || !body.trim()}>
              {busy ? "Saving…" : editingPostId ? "Save changes" : "Publish post"} <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </form>

      {(message || loadError) && <p className="social-message" role="alert">{message || loadError}</p>}

      <div className="post-list">
        {posts.length === 0 ? (
          <div className="post-empty">
            <span aria-hidden="true">✳</span>
            <h3>Your feed is ready for your network.</h3>
            <p>Your posts and updates from accepted connections will appear here. Nothing is pre-filled or simulated.</p>
          </div>
        ) : posts.map((post) => (
          <article className="post-card" key={post.id}>
            <div className="post-card-top">
              <div className="post-author">
                <span className="post-avatar" aria-hidden="true">{post.author_name.slice(0, 1).toUpperCase()}</span>
                <div>
                  {post.author_username && post.author_id !== currentUserId ? <Link href={`/u/${post.author_username}`} style={{color:"inherit",textDecoration:"none",fontWeight:700}}>{post.author_name}</Link> : <strong>{post.author_name}</strong>}
                  <time dateTime={post.created_at}>
                    {post.author_username ? `@${post.author_username} · ` : ""}{new Date(post.created_at).toLocaleString()}
                  </time>
                </div>
              </div>
              {post.author_id === currentUserId && (
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <button type="button" className="post-delete" onClick={()=>{setEditingPostId(post.id);setBody(post.body);window.scrollTo({top:0,behavior:"smooth"});}} aria-label="Edit this post">Edit</button>
                  <button
                    type="button"
                    className="post-delete"
                    onClick={() => removePost(post.id)}
                    disabled={deletingId === post.id}
                    aria-label="Delete this post"
                  >
                    {deletingId === post.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              )}
            </div>
            <p className="post-body">{post.body}</p>
            <PostInteractions postId={post.id} currentUserId={currentUserId} />
            {post.author_id !== currentUserId && <MemberSafetyActions currentUserId={currentUserId} targetUserId={post.author_id} targetPostId={post.id} />}
          </article>
        ))}
      </div>
    </section>
  );
}
