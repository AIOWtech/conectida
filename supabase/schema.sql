-- Conectida database schema for Supabase (PostgreSQL).
-- Run once in the Supabase SQL editor (or as a migration). It is idempotent for extensions only;
-- run it on a fresh project.

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type account_type as enum ('personal', 'creator', 'organisation');
create type post_kind as enum ('text', 'image', 'video', 'link', 'poll', 'question', 'article', 'announcement');
create type community_role as enum ('owner', 'admin', 'moderator', 'member');
create type member_status as enum ('active', 'pending', 'banned');
create type connection_status as enum ('pending', 'accepted', 'declined');

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user), organisations, preferences
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null default '',
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_url text,
  cover_url text,
  account_type account_type not null default 'personal',
  category text,                       -- creator niche / organisation industry
  profession text,
  location text,
  website text,
  interests text[] not null default '{}',
  is_verified boolean not null default false,
  onboarded boolean not null default false,
  deactivated_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,20}$')
);
create unique index profiles_username_key on profiles (lower(username));
create index profiles_display_name_trgm on profiles using gin (display_name gin_trgm_ops);
create index profiles_username_trgm on profiles using gin (username gin_trgm_ops);
create index profiles_account_type_idx on profiles (account_type);

create table organisations (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profiles (id) on delete cascade,
  legal_name text,
  industry text,
  size text,
  founded_year int check (founded_year between 1800 and 2100),
  headquarters text,
  created_at timestamptz not null default now()
);

create table user_preferences (
  user_id uuid primary key references profiles (id) on delete cascade,
  allow_messages_from text not null default 'everyone' check (allow_messages_from in ('everyone', 'connections', 'nobody')),
  allow_connection_requests boolean not null default true,
  show_online_status boolean not null default true,
  notify_reactions boolean not null default true,
  notify_comments boolean not null default true,
  notify_follows boolean not null default true,
  notify_connections boolean not null default true,
  notify_communities boolean not null default true,
  notify_mentions boolean not null default true,
  notify_events boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Social graph
-- ---------------------------------------------------------------------------
create table follows (
  follower_id uuid not null references profiles (id) on delete cascade,
  following_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follows_following_idx on follows (following_id);

create table connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references profiles (id) on delete cascade,
  addressee_id uuid not null references profiles (id) on delete cascade,
  status connection_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);
create unique index connections_pair_key on connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index connections_addressee_idx on connections (addressee_id, status);
create index connections_requester_idx on connections (requester_id, status);

create table blocks (
  blocker_id uuid not null references profiles (id) on delete cascade,
  blocked_id uuid not null references profiles (id) on delete cascade,
  kind text not null default 'block' check (kind in ('block', 'restrict')),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on blocks (blocked_id);

-- ---------------------------------------------------------------------------
-- Communities
-- ---------------------------------------------------------------------------
create table communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (char_length(name) between 3 and 60),
  description text not null default '' check (char_length(description) <= 1000),
  category text,
  cover_url text,
  is_private boolean not null default false,
  rules text[] not null default '{}',
  member_count int not null default 0,
  created_by uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index communities_name_trgm on communities using gin (name gin_trgm_ops);
create index communities_member_count_idx on communities (member_count desc);

create table community_members (
  community_id uuid not null references communities (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  role community_role not null default 'member',
  status member_status not null default 'active',
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
create index community_members_user_idx on community_members (user_id, status);

-- ---------------------------------------------------------------------------
-- Posts
-- ---------------------------------------------------------------------------
create table posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null,
  community_id uuid,
  kind post_kind not null default 'text',
  title text check (char_length(title) <= 160),
  body text not null default '' check (char_length(body) <= 10000),
  link_url text,
  repost_of uuid,
  reaction_count int not null default 0,
  comment_count int not null default 0,
  repost_count int not null default 0,
  created_at timestamptz not null default now(),
  engagement int generated always as (reaction_count + comment_count * 2 + repost_count * 3) stored,
  constraint posts_author_id_fkey foreign key (author_id) references profiles (id) on delete cascade,
  constraint posts_community_id_fkey foreign key (community_id) references communities (id) on delete cascade,
  constraint posts_repost_of_fkey foreign key (repost_of) references posts (id) on delete set null
);
create index posts_created_idx on posts (created_at desc);
create index posts_author_idx on posts (author_id, created_at desc);
create index posts_community_idx on posts (community_id, created_at desc);
create index posts_engagement_idx on posts (engagement desc, created_at desc);
create index posts_body_trgm on posts using gin (body gin_trgm_ops);

create table post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  url text not null,
  media_type text not null check (media_type in ('image', 'video')),
  position int not null default 0,
  width int,
  height int
);
create index post_media_post_idx on post_media (post_id, position);
create index post_media_type_idx on post_media (media_type);

create table poll_options (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  position int not null default 0,
  vote_count int not null default 0
);
create index poll_options_post_idx on poll_options (post_id, position);

create table poll_votes (
  post_id uuid not null references posts (id) on delete cascade,
  option_id uuid not null references poll_options (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table post_topics (
  post_id uuid not null references posts (id) on delete cascade,
  topic text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, topic)
);
create index post_topics_topic_idx on post_topics (topic, created_at desc);

create table comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  parent_id uuid references comments (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  like_count int not null default 0,
  created_at timestamptz not null default now()
);
create index comments_post_idx on comments (post_id, created_at);
create index comments_author_idx on comments (author_id, created_at desc);

create table reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  post_id uuid references posts (id) on delete cascade,
  comment_id uuid references comments (id) on delete cascade,
  kind text not null default 'like' check (kind in ('like', 'love', 'celebrate', 'insightful', 'laugh')),
  created_at timestamptz not null default now(),
  check ((post_id is not null)::int + (comment_id is not null)::int = 1)
);
create unique index reactions_post_unique on reactions (user_id, post_id) where post_id is not null;
create unique index reactions_comment_unique on reactions (user_id, comment_id) where comment_id is not null;
create index reactions_post_idx on reactions (post_id);

create table saved_items (
  user_id uuid not null references profiles (id) on delete cascade,
  item_type text not null check (item_type in ('post', 'opportunity', 'event')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

-- ---------------------------------------------------------------------------
-- Stories
-- ---------------------------------------------------------------------------
create table stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id) on delete cascade,
  media_url text not null,
  media_type text not null check (media_type in ('image', 'video')),
  caption text check (char_length(caption) <= 200),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);
create index stories_author_idx on stories (author_id, expires_at desc);
create index stories_expiry_idx on stories (expires_at);

create table story_views (
  story_id uuid not null references stories (id) on delete cascade,
  viewer_id uuid not null references profiles (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);

create table story_reactions (
  story_id uuid not null references stories (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) <= 8),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create table story_replies (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
create table conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  title text check (char_length(title) <= 80),
  created_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table conversation_members (
  conversation_id uuid not null references conversations (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  last_read_at timestamptz not null default now(),
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index conversation_members_user_idx on conversation_members (user_id);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations (id) on delete cascade,
  sender_id uuid not null references profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 4000),
  reply_to_id uuid references messages (id) on delete set null,
  attachment_path text,
  attachment_type text check (attachment_type in ('image', 'file')),
  attachment_name text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (char_length(body) > 0 or attachment_path is not null)
);
create index messages_conversation_idx on messages (conversation_id, created_at desc);
create index messages_body_trgm on messages using gin (body gin_trgm_ops);

create table message_reactions (
  message_id uuid not null references messages (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  emoji text not null check (char_length(emoji) <= 8),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

-- ---------------------------------------------------------------------------
-- Events and opportunities
-- ---------------------------------------------------------------------------
create table events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references profiles (id) on delete cascade,
  community_id uuid references communities (id) on delete set null,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 4000),
  cover_url text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  is_online boolean not null default false,
  location text,
  online_url text,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index events_starts_idx on events (starts_at);
create index events_title_trgm on events using gin (title gin_trgm_ops);

create table event_attendees (
  event_id uuid not null references events (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  status text not null default 'going' check (status in ('going', 'interested')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index event_attendees_user_idx on event_attendees (user_id);

create table event_discussions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now()
);
create index event_discussions_event_idx on event_discussions (event_id, created_at);

create table opportunities (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 6000),
  kind text not null default 'job' check (kind in ('job', 'internship', 'freelance', 'collaboration', 'volunteer')),
  location text,
  is_remote boolean not null default false,
  apply_url text not null,
  deadline date,
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);
create index opportunities_created_idx on opportunities (created_at desc);
create index opportunities_poster_idx on opportunities (poster_id);
create index opportunities_title_trgm on opportunities using gin (title gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Notifications, reports, AI usage
-- ---------------------------------------------------------------------------
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  actor_id uuid references profiles (id) on delete cascade,
  type text not null check (type in ('reaction', 'comment', 'reply', 'follow', 'connection_request', 'connection_accepted', 'community_join', 'community_request', 'mention', 'event_rsvp', 'story_reply', 'story_reaction')),
  post_id uuid references posts (id) on delete cascade,
  comment_id uuid references comments (id) on delete cascade,
  community_id uuid references communities (id) on delete cascade,
  event_id uuid references events (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);
create index notifications_unread_idx on notifications (user_id) where read_at is null;

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'profile', 'community', 'message', 'event', 'opportunity')),
  target_id uuid not null,
  community_id uuid references communities (id) on delete cascade,
  reason text not null check (reason in ('spam', 'harassment', 'hate', 'violence', 'nudity', 'misinformation', 'scam', 'other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'actioned', 'dismissed')),
  created_at timestamptz not null default now()
);
create index reports_community_idx on reports (community_id, status);

create table ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);
create index ai_usage_user_idx on ai_usage (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so policies can use them without recursion)
-- ---------------------------------------------------------------------------
create or replace function is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from blocks
    where kind = 'block' and ((blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
  );
$$;

create or replace function is_conversation_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from conversation_members where conversation_id = cid and user_id = auth.uid());
$$;

create or replace function is_community_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from community_members where community_id = cid and user_id = auth.uid() and status = 'active');
$$;

create or replace function is_community_staff(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from community_members
    where community_id = cid and user_id = auth.uid() and status = 'active' and role in ('owner', 'admin', 'moderator')
  );
$$;

create or replace function is_community_admin(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from community_members
    where community_id = cid and user_id = auth.uid() and status = 'active' and role in ('owner', 'admin')
  );
$$;

create or replace function community_is_public(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select not is_private from communities where id = cid), false);
$$;

create or replace function are_connected(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from connections
    where status = 'accepted' and ((requester_id = a and addressee_id = b) or (requester_id = b and addressee_id = a))
  );
$$;

create or replace function can_post_opportunity() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and account_type in ('organisation', 'creator'));
$$;

create or replace function can_post_announcement() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and account_type in ('organisation', 'creator'));
$$;

create or replace function pref_enabled(uid uuid, col text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare ok boolean;
begin
  execute format('select %I from user_preferences where user_id = $1', col) into ok using uid;
  return coalesce(ok, true);
end;
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
-- New auth user -> profile + preferences. Username is a placeholder until onboarding.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username, display_name)
  values (
    new.id,
    'user_' || substr(replace(new.id::text, '-', ''), 1, 12),
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1))
  );
  insert into user_preferences (user_id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Prevent users from granting themselves verification.
create or replace function protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and new.is_verified is distinct from old.is_verified then
    new.is_verified := old.is_verified;
  end if;
  return new;
end;
$$;
create trigger profiles_protect before update on profiles
  for each row execute function protect_profile_fields();

-- Community owner membership and counters
create or replace function community_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into community_members (community_id, user_id, role, status)
  values (new.id, new.created_by, 'owner', 'active');
  return new;
end;
$$;
create trigger communities_owner after insert on communities
  for each row execute function community_after_insert();

create or replace function community_member_count() returns trigger
language plpgsql security definer set search_path = public as $$
declare cid uuid := coalesce(new.community_id, old.community_id);
begin
  update communities set member_count = (
    select count(*) from community_members where community_id = cid and status = 'active'
  ) where id = cid;
  return null;
end;
$$;
create trigger community_members_count after insert or update or delete on community_members
  for each row execute function community_member_count();

-- Post counters
create or replace function bump_post_counters() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'reactions' then
    if coalesce(new.post_id, old.post_id) is not null then
      update posts set reaction_count = (select count(*) from reactions where post_id = coalesce(new.post_id, old.post_id))
      where id = coalesce(new.post_id, old.post_id);
    else
      update comments set like_count = (select count(*) from reactions where comment_id = coalesce(new.comment_id, old.comment_id))
      where id = coalesce(new.comment_id, old.comment_id);
    end if;
  elsif tg_table_name = 'comments' then
    update posts set comment_count = (select count(*) from comments where post_id = coalesce(new.post_id, old.post_id))
    where id = coalesce(new.post_id, old.post_id);
  elsif tg_table_name = 'posts' then
    if coalesce(new.repost_of, old.repost_of) is not null then
      update posts set repost_count = (select count(*) from posts where repost_of = coalesce(new.repost_of, old.repost_of))
      where id = coalesce(new.repost_of, old.repost_of);
    end if;
  end if;
  return null;
end;
$$;
create trigger reactions_counters after insert or delete on reactions
  for each row execute function bump_post_counters();
create trigger comments_counters after insert or delete on comments
  for each row execute function bump_post_counters();
create trigger posts_repost_counters after insert or delete on posts
  for each row execute function bump_post_counters();

-- Poll vote counters
create or replace function bump_poll_votes() returns trigger
language plpgsql security definer set search_path = public as $$
declare oid uuid := coalesce(new.option_id, old.option_id);
begin
  update poll_options set vote_count = (select count(*) from poll_votes where option_id = oid) where id = oid;
  return null;
end;
$$;
create trigger poll_votes_counters after insert or delete on poll_votes
  for each row execute function bump_poll_votes();

-- Hashtags -> post_topics, mentions -> notifications
create or replace function index_post_text() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text; m text; uid uuid;
begin
  for t in select distinct lower((regexp_matches(new.body, '#([A-Za-z0-9_]{2,40})', 'g'))[1]) loop
    insert into post_topics (post_id, topic) values (new.id, t) on conflict do nothing;
  end loop;
  for m in select distinct lower((regexp_matches(new.body, '@([A-Za-z0-9_]{3,20})', 'g'))[1]) loop
    select id into uid from profiles where lower(username) = m;
    if uid is not null and uid <> new.author_id and pref_enabled(uid, 'notify_mentions') and not is_blocked_between(uid, new.author_id) then
      insert into notifications (user_id, actor_id, type, post_id) values (uid, new.author_id, 'mention', new.id);
    end if;
  end loop;
  return null;
end;
$$;
create trigger posts_index_text after insert on posts
  for each row execute function index_post_text();

create or replace function notify_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare post_author uuid; parent_author uuid; m text; uid uuid;
begin
  select author_id into post_author from posts where id = new.post_id;
  if new.parent_id is not null then
    select author_id into parent_author from comments where id = new.parent_id;
    if parent_author <> new.author_id and pref_enabled(parent_author, 'notify_comments') then
      insert into notifications (user_id, actor_id, type, post_id, comment_id)
      values (parent_author, new.author_id, 'reply', new.post_id, new.id);
    end if;
  end if;
  if post_author <> new.author_id and post_author is distinct from parent_author and pref_enabled(post_author, 'notify_comments') then
    insert into notifications (user_id, actor_id, type, post_id, comment_id)
    values (post_author, new.author_id, 'comment', new.post_id, new.id);
  end if;
  for m in select distinct lower((regexp_matches(new.body, '@([A-Za-z0-9_]{3,20})', 'g'))[1]) loop
    select id into uid from profiles where lower(username) = m;
    if uid is not null and uid <> new.author_id and pref_enabled(uid, 'notify_mentions') and not is_blocked_between(uid, new.author_id) then
      insert into notifications (user_id, actor_id, type, post_id, comment_id) values (uid, new.author_id, 'mention', new.post_id, new.id);
    end if;
  end loop;
  return null;
end;
$$;
create trigger comments_notify after insert on comments
  for each row execute function notify_comment();

create or replace function notify_reaction() returns trigger
language plpgsql security definer set search_path = public as $$
declare target uuid; pid uuid;
begin
  if new.post_id is not null then
    select author_id into target from posts where id = new.post_id;
    pid := new.post_id;
  else
    select author_id, post_id into target, pid from comments where id = new.comment_id;
  end if;
  if target is not null and target <> new.user_id and pref_enabled(target, 'notify_reactions') then
    insert into notifications (user_id, actor_id, type, post_id, comment_id)
    values (target, new.user_id, 'reaction', pid, new.comment_id);
  end if;
  return null;
end;
$$;
create trigger reactions_notify after insert on reactions
  for each row execute function notify_reaction();

create or replace function notify_follow() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pref_enabled(new.following_id, 'notify_follows') then
    insert into notifications (user_id, actor_id, type) values (new.following_id, new.follower_id, 'follow');
  end if;
  return null;
end;
$$;
create trigger follows_notify after insert on follows
  for each row execute function notify_follow();

create or replace function notify_connection() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and pref_enabled(new.addressee_id, 'notify_connections') then
    insert into notifications (user_id, actor_id, type) values (new.addressee_id, new.requester_id, 'connection_request');
  elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status <> 'accepted' and pref_enabled(new.requester_id, 'notify_connections') then
    insert into notifications (user_id, actor_id, type) values (new.requester_id, new.addressee_id, 'connection_accepted');
  end if;
  return null;
end;
$$;
create trigger connections_notify after insert or update on connections
  for each row execute function notify_connection();

create or replace function notify_community_membership() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  if new.role = 'member' and (tg_op = 'INSERT') then
    select created_by into owner from communities where id = new.community_id;
    if owner is not null and owner <> new.user_id and pref_enabled(owner, 'notify_communities') then
      insert into notifications (user_id, actor_id, type, community_id)
      values (owner, new.user_id, case when new.status = 'pending' then 'community_request' else 'community_join' end, new.community_id);
    end if;
  end if;
  return null;
end;
$$;
create trigger community_members_notify after insert on community_members
  for each row execute function notify_community_membership();

create or replace function notify_event_rsvp() returns trigger
language plpgsql security definer set search_path = public as $$
declare host uuid;
begin
  select host_id into host from events where id = new.event_id;
  if host <> new.user_id and new.status = 'going' and pref_enabled(host, 'notify_events') then
    insert into notifications (user_id, actor_id, type, event_id) values (host, new.user_id, 'event_rsvp', new.event_id);
  end if;
  return null;
end;
$$;
create trigger event_attendees_notify after insert on event_attendees
  for each row execute function notify_event_rsvp();

create or replace function notify_story_activity() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; actor uuid; kind text;
begin
  if tg_table_name = 'story_replies' then
    actor := new.author_id; kind := 'story_reply';
  else
    actor := new.user_id; kind := 'story_reaction';
  end if;
  select author_id into owner from stories where id = new.story_id;
  if owner is not null and owner <> actor and pref_enabled(owner, 'notify_reactions') then
    insert into notifications (user_id, actor_id, type) values (owner, actor, kind);
  end if;
  return null;
end;
$$;
create trigger story_replies_notify after insert on story_replies
  for each row execute function notify_story_activity();
create trigger story_reactions_notify after insert on story_reactions
  for each row execute function notify_story_activity();

-- Messages bump the conversation and the sender's own read marker.
create or replace function after_message_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update conversations set last_message_at = new.created_at where id = new.conversation_id;
  update conversation_members set last_read_at = new.created_at
  where conversation_id = new.conversation_id and user_id = new.sender_id;
  return null;
end;
$$;
create trigger messages_after_insert after insert on messages
  for each row execute function after_message_insert();

-- ---------------------------------------------------------------------------
-- RPC functions used by the app
-- ---------------------------------------------------------------------------
create or replace function create_direct_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cid uuid; pref text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if other = me then raise exception 'You cannot message yourself'; end if;
  if is_blocked_between(me, other) or exists (select 1 from blocks where blocker_id = other and blocked_id = me and kind = 'restrict') then
    raise exception 'You cannot message this person';
  end if;
  select cm1.conversation_id into cid
  from conversation_members cm1
  join conversation_members cm2 on cm2.conversation_id = cm1.conversation_id and cm2.user_id = other
  join conversations c on c.id = cm1.conversation_id and c.is_group = false
  where cm1.user_id = me limit 1;
  if cid is not null then return cid; end if;
  select allow_messages_from into pref from user_preferences where user_id = other;
  if pref = 'nobody' or (pref = 'connections' and not are_connected(me, other)) then
    raise exception 'This person is not accepting messages from you';
  end if;
  insert into conversations (is_group, created_by) values (false, me) returning id into cid;
  insert into conversation_members (conversation_id, user_id, role) values (cid, me, 'member'), (cid, other, 'member');
  return cid;
end;
$$;

create or replace function create_group_conversation(group_title text, members uuid[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cid uuid; m uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if coalesce(array_length(members, 1), 0) < 2 then raise exception 'Groups need at least two other people'; end if;
  insert into conversations (is_group, title, created_by) values (true, left(trim(group_title), 80), me) returning id into cid;
  insert into conversation_members (conversation_id, user_id, role) values (cid, me, 'admin');
  foreach m in array members loop
    if m <> me and not is_blocked_between(me, m) then
      insert into conversation_members (conversation_id, user_id) values (cid, m) on conflict do nothing;
    end if;
  end loop;
  return cid;
end;
$$;

create or replace function add_group_members(cid uuid, members uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); m uuid;
begin
  if not exists (select 1 from conversation_members cm join conversations c on c.id = cm.conversation_id
                 where cm.conversation_id = cid and cm.user_id = me and c.is_group and cm.role = 'admin') then
    raise exception 'Only group admins can add people';
  end if;
  foreach m in array members loop
    if not is_blocked_between(me, m) then
      insert into conversation_members (conversation_id, user_id) values (cid, m) on conflict do nothing;
    end if;
  end loop;
end;
$$;

create or replace function my_conversations() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(row order by (row ->> 'last_message_at') desc), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'id', c.id,
      'is_group', c.is_group,
      'title', c.title,
      'last_message_at', c.last_message_at,
      'muted', me.muted,
      'last_read_at', me.last_read_at,
      'role', me.role,
      'unread', (select count(*) from messages m where m.conversation_id = c.id and m.sender_id <> auth.uid() and m.created_at > me.last_read_at and m.deleted_at is null),
      'last_message', (select jsonb_build_object('body', m.body, 'sender_id', m.sender_id, 'created_at', m.created_at, 'attachment_type', m.attachment_type, 'deleted', m.deleted_at is not null)
                       from messages m where m.conversation_id = c.id order by m.created_at desc limit 1),
      'members', (select jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'display_name', p.display_name, 'avatar_url', p.avatar_url, 'last_read_at', cm.last_read_at, 'role', cm.role))
                  from conversation_members cm join profiles p on p.id = cm.user_id where cm.conversation_id = c.id)
    ) as row
    from conversations c
    join conversation_members me on me.conversation_id = c.id and me.user_id = auth.uid()
  ) t;
$$;

create or replace function unread_message_count() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from messages m
  join conversation_members me on me.conversation_id = m.conversation_id and me.user_id = auth.uid()
  where m.sender_id <> auth.uid() and m.created_at > me.last_read_at and m.deleted_at is null and not me.muted;
$$;

create or replace function mark_conversation_read(cid uuid) returns void
language sql security definer set search_path = public as $$
  update conversation_members set last_read_at = now() where conversation_id = cid and user_id = auth.uid();
$$;

create or replace function suggested_people(lim int default 6)
returns table (id uuid, username text, display_name text, avatar_url text, is_verified boolean, account_type account_type, profession text, mutual_count bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.display_name, p.avatar_url, p.is_verified, p.account_type, p.profession,
    (select count(*) from follows a join follows b on b.follower_id = a.following_id
      where a.follower_id = auth.uid() and b.following_id = p.id) as mutual_count
  from profiles p
  where p.id <> auth.uid() and p.onboarded and p.deactivated_at is null
    and not exists (select 1 from follows f where f.follower_id = auth.uid() and f.following_id = p.id)
    and not is_blocked_between(auth.uid(), p.id)
  order by mutual_count desc, p.created_at desc
  limit lim;
$$;

create or replace function mutual_connection_count(other uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from follows a join follows b on b.follower_id = a.following_id
  where a.follower_id = auth.uid() and b.following_id = other;
$$;

create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;

create or replace function touch_last_seen() returns void
language sql security definer set search_path = public as $$
  update profiles set last_seen_at = now() where id = auth.uid();
$$;

-- Optional housekeeping: call from a Supabase cron job to remove expired stories.
create or replace function purge_expired_stories() returns void
language sql security definer set search_path = public as $$
  delete from stories where expires_at < now() - interval '1 day';
$$;

create or replace view trending_topics as
  select topic, count(*)::int as post_count
  from post_topics
  where created_at > now() - interval '7 days'
  group by topic
  order by post_count desc, topic
  limit 20;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table organisations enable row level security;
alter table user_preferences enable row level security;
alter table follows enable row level security;
alter table connections enable row level security;
alter table blocks enable row level security;
alter table communities enable row level security;
alter table community_members enable row level security;
alter table posts enable row level security;
alter table post_media enable row level security;
alter table poll_options enable row level security;
alter table poll_votes enable row level security;
alter table post_topics enable row level security;
alter table comments enable row level security;
alter table reactions enable row level security;
alter table saved_items enable row level security;
alter table stories enable row level security;
alter table story_views enable row level security;
alter table story_reactions enable row level security;
alter table story_replies enable row level security;
alter table conversations enable row level security;
alter table conversation_members enable row level security;
alter table messages enable row level security;
alter table message_reactions enable row level security;
alter table events enable row level security;
alter table event_attendees enable row level security;
alter table event_discussions enable row level security;
alter table opportunities enable row level security;
alter table notifications enable row level security;
alter table reports enable row level security;
alter table ai_usage enable row level security;

-- profiles
create policy profiles_select on profiles for select to authenticated
  using (deactivated_at is null or id = auth.uid());
create policy profiles_update on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- organisations
create policy organisations_select on organisations for select to authenticated using (true);
create policy organisations_insert on organisations for insert to authenticated with check (profile_id = auth.uid());
create policy organisations_update on organisations for update to authenticated using (profile_id = auth.uid());

-- preferences
create policy preferences_select on user_preferences for select to authenticated using (user_id = auth.uid());
create policy preferences_update on user_preferences for update to authenticated using (user_id = auth.uid());

-- follows
create policy follows_select on follows for select to authenticated using (true);
create policy follows_insert on follows for insert to authenticated
  with check (follower_id = auth.uid() and not is_blocked_between(follower_id, following_id));
create policy follows_delete on follows for delete to authenticated using (follower_id = auth.uid());

-- connections
create policy connections_select on connections for select to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid() or status = 'accepted');
create policy connections_insert on connections for insert to authenticated
  with check (
    requester_id = auth.uid() and status = 'pending' and not is_blocked_between(requester_id, addressee_id)
    and coalesce((select allow_connection_requests from user_preferences where user_id = addressee_id), true)
  );
create policy connections_update on connections for update to authenticated
  using (addressee_id = auth.uid() and status = 'pending')
  with check (addressee_id = auth.uid() and status in ('accepted', 'declined'));
create policy connections_delete on connections for delete to authenticated
  using (requester_id = auth.uid() or addressee_id = auth.uid());

-- blocks (private to the blocker)
create policy blocks_select on blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_insert on blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy blocks_update on blocks for update to authenticated using (blocker_id = auth.uid());
create policy blocks_delete on blocks for delete to authenticated using (blocker_id = auth.uid());

-- communities
create policy communities_select on communities for select to authenticated using (true);
create policy communities_insert on communities for insert to authenticated with check (created_by = auth.uid());
create policy communities_update on communities for update to authenticated using (is_community_admin(id));
create policy communities_delete on communities for delete to authenticated using (created_by = auth.uid());

create policy community_members_select on community_members for select to authenticated
  using (user_id = auth.uid() or is_community_staff(community_id) or (status = 'active' and (community_is_public(community_id) or is_community_member(community_id))));
create policy community_members_insert on community_members for insert to authenticated
  with check (
    user_id = auth.uid() and role = 'member'
    and ((community_is_public(community_id) and status = 'active') or (not community_is_public(community_id) and status = 'pending'))
  );
create policy community_members_update on community_members for update to authenticated
  using (is_community_admin(community_id) or (is_community_staff(community_id) and role = 'member'))
  with check (is_community_admin(community_id) or (is_community_staff(community_id) and role = 'member'));
create policy community_members_delete on community_members for delete to authenticated
  using (user_id = auth.uid() or is_community_staff(community_id));

-- posts
create policy posts_select on posts for select to authenticated
  using (
    not is_blocked_between(auth.uid(), author_id)
    and (community_id is null or community_is_public(community_id) or is_community_member(community_id))
  );
create policy posts_insert on posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and (community_id is null or is_community_member(community_id))
    and (kind <> 'announcement' or can_post_announcement())
  );
create policy posts_update on posts for update to authenticated using (author_id = auth.uid());
create policy posts_delete on posts for delete to authenticated
  using (author_id = auth.uid() or (community_id is not null and is_community_staff(community_id)));

create policy post_media_select on post_media for select to authenticated
  using (exists (select 1 from posts p where p.id = post_id));
create policy post_media_insert on post_media for insert to authenticated
  with check (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));
create policy post_media_delete on post_media for delete to authenticated
  using (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));

create policy poll_options_select on poll_options for select to authenticated
  using (exists (select 1 from posts p where p.id = post_id));
create policy poll_options_insert on poll_options for insert to authenticated
  with check (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));

create policy poll_votes_select on poll_votes for select to authenticated using (user_id = auth.uid());
create policy poll_votes_insert on poll_votes for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from poll_options o where o.id = option_id and o.post_id = poll_votes.post_id)
    and exists (select 1 from posts p where p.id = post_id)
  );

create policy post_topics_select on post_topics for select to authenticated using (true);

-- comments
create policy comments_select on comments for select to authenticated
  using (exists (select 1 from posts p where p.id = post_id) and not is_blocked_between(auth.uid(), author_id));
create policy comments_insert on comments for insert to authenticated
  with check (author_id = auth.uid() and exists (select 1 from posts p where p.id = post_id));
create policy comments_delete on comments for delete to authenticated
  using (author_id = auth.uid() or exists (select 1 from posts p where p.id = post_id and (p.author_id = auth.uid() or (p.community_id is not null and is_community_staff(p.community_id)))));

-- reactions
create policy reactions_select on reactions for select to authenticated using (true);
create policy reactions_insert on reactions for insert to authenticated with check (user_id = auth.uid());
create policy reactions_update on reactions for update to authenticated using (user_id = auth.uid());
create policy reactions_delete on reactions for delete to authenticated using (user_id = auth.uid());

-- saved items (private)
create policy saved_select on saved_items for select to authenticated using (user_id = auth.uid());
create policy saved_insert on saved_items for insert to authenticated with check (user_id = auth.uid());
create policy saved_delete on saved_items for delete to authenticated using (user_id = auth.uid());

-- stories: visible while unexpired (and always to the author)
create policy stories_select on stories for select to authenticated
  using ((author_id = auth.uid() or (expires_at > now() and not is_blocked_between(auth.uid(), author_id))));
create policy stories_insert on stories for insert to authenticated with check (author_id = auth.uid());
create policy stories_delete on stories for delete to authenticated using (author_id = auth.uid());

create policy story_views_select on story_views for select to authenticated
  using (viewer_id = auth.uid() or exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));
create policy story_views_insert on story_views for insert to authenticated
  with check (viewer_id = auth.uid() and exists (select 1 from stories s where s.id = story_id and s.expires_at > now()));

create policy story_reactions_select on story_reactions for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));
create policy story_reactions_insert on story_reactions for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from stories s where s.id = story_id and s.expires_at > now()));
create policy story_reactions_update on story_reactions for update to authenticated using (user_id = auth.uid());
create policy story_reactions_delete on story_reactions for delete to authenticated using (user_id = auth.uid());

create policy story_replies_select on story_replies for select to authenticated
  using (author_id = auth.uid() or exists (select 1 from stories s where s.id = story_id and s.author_id = auth.uid()));
create policy story_replies_insert on story_replies for insert to authenticated
  with check (author_id = auth.uid() and exists (select 1 from stories s where s.id = story_id and s.expires_at > now()));

-- messaging
create policy conversations_select on conversations for select to authenticated using (is_conversation_member(id));
create policy conversations_update on conversations for update to authenticated
  using (exists (select 1 from conversation_members cm where cm.conversation_id = id and cm.user_id = auth.uid() and cm.role = 'admin') and is_group);

create policy conversation_members_select on conversation_members for select to authenticated
  using (is_conversation_member(conversation_id));
create policy conversation_members_update on conversation_members for update to authenticated using (user_id = auth.uid());
create policy conversation_members_delete on conversation_members for delete to authenticated using (user_id = auth.uid());

create policy messages_select on messages for select to authenticated using (is_conversation_member(conversation_id));
create policy messages_insert on messages for insert to authenticated
  with check (sender_id = auth.uid() and is_conversation_member(conversation_id));
create policy messages_update on messages for update to authenticated using (sender_id = auth.uid());

create policy message_reactions_select on message_reactions for select to authenticated
  using (exists (select 1 from messages m where m.id = message_id and is_conversation_member(m.conversation_id)));
create policy message_reactions_insert on message_reactions for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from messages m where m.id = message_id and is_conversation_member(m.conversation_id)));
create policy message_reactions_delete on message_reactions for delete to authenticated using (user_id = auth.uid());

-- events
create policy events_select on events for select to authenticated using (true);
create policy events_insert on events for insert to authenticated
  with check (host_id = auth.uid() and (community_id is null or is_community_member(community_id)));
create policy events_update on events for update to authenticated using (host_id = auth.uid());
create policy events_delete on events for delete to authenticated using (host_id = auth.uid());

create policy event_attendees_select on event_attendees for select to authenticated using (true);
create policy event_attendees_insert on event_attendees for insert to authenticated with check (user_id = auth.uid());
create policy event_attendees_update on event_attendees for update to authenticated using (user_id = auth.uid());
create policy event_attendees_delete on event_attendees for delete to authenticated using (user_id = auth.uid());

create policy event_discussions_select on event_discussions for select to authenticated using (true);
create policy event_discussions_insert on event_discussions for insert to authenticated with check (author_id = auth.uid());
create policy event_discussions_delete on event_discussions for delete to authenticated
  using (author_id = auth.uid() or exists (select 1 from events e where e.id = event_id and e.host_id = auth.uid()));

-- opportunities
create policy opportunities_select on opportunities for select to authenticated using (true);
create policy opportunities_insert on opportunities for insert to authenticated
  with check (poster_id = auth.uid() and can_post_opportunity());
create policy opportunities_update on opportunities for update to authenticated using (poster_id = auth.uid());
create policy opportunities_delete on opportunities for delete to authenticated using (poster_id = auth.uid());

-- notifications (created only by triggers)
create policy notifications_select on notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on notifications for update to authenticated using (user_id = auth.uid());
create policy notifications_delete on notifications for delete to authenticated using (user_id = auth.uid());

-- reports: reporters see their own; community staff see reports for their community
create policy reports_insert on reports for insert to authenticated with check (reporter_id = auth.uid());
create policy reports_select on reports for select to authenticated
  using (reporter_id = auth.uid() or (community_id is not null and is_community_staff(community_id)));
create policy reports_update on reports for update to authenticated
  using (community_id is not null and is_community_staff(community_id));

-- ai usage (server inserts as the signed-in user)
create policy ai_usage_select on ai_usage for select to authenticated using (user_id = auth.uid());
create policy ai_usage_insert on ai_usage for insert to authenticated with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table message_reactions;
alter publication supabase_realtime add table notifications;
alter publication supabase_realtime add table conversation_members;
alter publication supabase_realtime add table event_discussions;

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit) values
  ('avatars', 'avatars', true, 5242880),
  ('covers', 'covers', true, 10485760),
  ('post-media', 'post-media', true, 52428800),
  ('story-media', 'story-media', true, 52428800),
  ('message-attachments', 'message-attachments', false, 26214400)
on conflict (id) do nothing;

-- Public buckets: anyone can read; users write only inside their own folder ({user_id}/...).
create policy "public media read" on storage.objects for select
  using (bucket_id in ('avatars', 'covers', 'post-media', 'story-media'));
create policy "own folder upload" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars', 'covers', 'post-media', 'story-media') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder update" on storage.objects for update to authenticated
  using (bucket_id in ('avatars', 'covers', 'post-media', 'story-media') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder delete" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars', 'covers', 'post-media', 'story-media') and (storage.foldername(name))[1] = auth.uid()::text);

-- Private message attachments: path is {conversation_id}/{file}; only members can read or upload.
create policy "members read attachments" on storage.objects for select to authenticated
  using (bucket_id = 'message-attachments' and is_conversation_member(((storage.foldername(name))[1])::uuid));
create policy "members upload attachments" on storage.objects for insert to authenticated
  with check (bucket_id = 'message-attachments' and is_conversation_member(((storage.foldername(name))[1])::uuid));
