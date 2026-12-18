export type AccountType = "personal" | "creator" | "organisation";
export type PostKind = "text" | "image" | "video" | "link" | "poll" | "question" | "article" | "announcement";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  cover_url: string | null;
  account_type: AccountType;
  category: string | null;
  profession: string | null;
  location: string | null;
  website: string | null;
  interests: string[];
  is_verified: boolean;
  onboarded: boolean;
  created_at: string;
}

export type PersonLite = Pick<Profile, "id" | "username" | "display_name" | "avatar_url" | "is_verified" | "account_type"> & {
  profession?: string | null;
  mutual_count?: number;
};

export interface PostMedia {
  id: string;
  url: string;
  media_type: "image" | "video";
  position: number;
}

export interface PollOption {
  id: string;
  label: string;
  position: number;
  vote_count: number;
}

export interface Post {
  id: string;
  author_id: string;
  community_id: string | null;
  kind: PostKind;
  title: string | null;
  body: string;
  link_url: string | null;
  repost_of: string | null;
  reaction_count: number;
  comment_count: number;
  repost_count: number;
  created_at: string;
  author: PersonLite;
  community: { id: string; slug: string; name: string } | null;
  media: PostMedia[];
  options: PollOption[];
  original: (Omit<Post, "original" | "community" | "options" | "repost_of"> & { community?: null }) | null;
  // viewer state, filled by hydratePosts
  my_reaction?: string | null;
  saved?: boolean;
  following_author?: boolean;
  my_vote?: string | null;
  my_repost?: boolean;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  body: string;
  like_count: number;
  created_at: string;
  author: PersonLite;
  liked?: boolean;
}

export interface Community {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string | null;
  cover_url: string | null;
  is_private: boolean;
  rules: string[];
  member_count: number;
  created_by: string;
  created_at: string;
}

export interface EventItem {
  id: string;
  host_id: string;
  community_id: string | null;
  title: string;
  description: string;
  cover_url: string | null;
  starts_at: string;
  ends_at: string | null;
  is_online: boolean;
  location: string | null;
  online_url: string | null;
  created_at: string;
  host?: PersonLite;
}

export interface Opportunity {
  id: string;
  poster_id: string;
  title: string;
  description: string;
  kind: "job" | "internship" | "freelance" | "collaboration" | "volunteer";
  location: string | null;
  is_remote: boolean;
  apply_url: string;
  deadline: string | null;
  is_open: boolean;
  created_at: string;
  poster?: PersonLite & { category?: string | null };
}

export interface NotificationItem {
  id: string;
  type: string;
  read_at: string | null;
  created_at: string;
  post_id: string | null;
  comment_id: string | null;
  community_id: string | null;
  event_id: string | null;
  actor: PersonLite | null;
  community?: { slug: string; name: string } | null;
}

export interface ConversationMember {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  last_read_at: string;
  role: string;
}

export interface ConversationSummary {
  id: string;
  is_group: boolean;
  title: string | null;
  last_message_at: string;
  muted: boolean;
  last_read_at: string;
  role: string;
  unread: number;
  last_message: { body: string; sender_id: string; created_at: string; attachment_type: string | null; deleted: boolean } | null;
  members: ConversationMember[];
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  reply_to_id: string | null;
  attachment_path: string | null;
  attachment_type: "image" | "file" | null;
  attachment_name: string | null;
  created_at: string;
  deleted_at: string | null;
}
