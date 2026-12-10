-- Conectida next-stage foundation: reactions, comments, bookmarks, private messaging and member preferences.
create table public.post_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null default 'like' check (reaction in ('like','support','insightful')),
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
create index post_reactions_post_idx on public.post_reactions(post_id, created_at desc);
alter table public.post_reactions enable row level security;
grant select, insert, update, delete on public.post_reactions to authenticated;
create policy "Visible post reactions follow post visibility" on public.post_reactions
for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
create policy "Members can react to visible posts" on public.post_reactions
for insert to authenticated with check (user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy "Members can change their own reactions" on public.post_reactions
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Members can remove their own reactions" on public.post_reactions
for delete to authenticated using (user_id = (select auth.uid()));

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index post_comments_post_created_idx on public.post_comments(post_id, created_at asc);
alter table public.post_comments enable row level security;
grant select, insert, update, delete on public.post_comments to authenticated;
create policy "Comments follow post visibility" on public.post_comments
for select to authenticated using (exists (select 1 from public.posts p where p.id = post_id));
create policy "Members can comment on visible posts" on public.post_comments
for insert to authenticated with check (author_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy "Authors can edit their comments" on public.post_comments
for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "Authors can delete their comments" on public.post_comments
for delete to authenticated using (author_id = (select auth.uid()));

create table public.saved_posts (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
alter table public.saved_posts enable row level security;
grant select, insert, delete on public.saved_posts to authenticated;
create policy "Members manage their own saved posts" on public.saved_posts
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index conversation_members_user_idx on public.conversation_members(user_id, joined_at desc);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_conversation_created_idx on public.messages(conversation_id, created_at desc);
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
grant select on public.conversations, public.conversation_members, public.messages to authenticated;
grant insert, update, delete on public.messages to authenticated;
create policy "Conversation members can view conversations" on public.conversations
for select to authenticated using (exists (select 1 from public.conversation_members cm where cm.conversation_id = id and cm.user_id = (select auth.uid())));
create policy "Members can view their conversation membership" on public.conversation_members
for select to authenticated using (user_id = (select auth.uid()));
create policy "Conversation members can read messages" on public.messages
for select to authenticated using (exists (select 1 from public.conversation_members cm where cm.conversation_id = messages.conversation_id and cm.user_id = (select auth.uid())));
create or replace function private.can_send_conectida_message(p_conversation_id uuid, p_sender_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_sender_id = auth.uid()
    and exists (
      select 1 from public.conversation_members mine
      join public.conversation_members other on other.conversation_id = mine.conversation_id and other.user_id <> mine.user_id
      join public.connection_requests cr on cr.status = 'accepted'
        and ((cr.requester_id = mine.user_id and cr.recipient_id = other.user_id)
          or (cr.recipient_id = mine.user_id and cr.requester_id = other.user_id))
      where mine.conversation_id = p_conversation_id and mine.user_id = p_sender_id
        and not exists (
          select 1 from public.user_blocks b
          where (b.blocker_id = mine.user_id and b.blocked_id = other.user_id)
             or (b.blocker_id = other.user_id and b.blocked_id = mine.user_id)
        )
    );
$$;
revoke all on function private.can_send_conectida_message(uuid,uuid) from public, anon, authenticated;
grant execute on function private.can_send_conectida_message(uuid,uuid) to authenticated;
create policy "Members can send messages in their conversations" on public.messages
for insert to authenticated with check (private.can_send_conectida_message(messages.conversation_id, messages.sender_id));
create policy "Senders can delete their own messages" on public.messages
for delete to authenticated using (sender_id = (select auth.uid()));
create policy "Members can update message read status" on public.messages
for update to authenticated using (sender_id <> (select auth.uid()) and exists (select 1 from public.conversation_members cm where cm.conversation_id = messages.conversation_id and cm.user_id = (select auth.uid())))
with check (sender_id <> (select auth.uid()) and exists (select 1 from public.conversation_members cm where cm.conversation_id = messages.conversation_id and cm.user_id = (select auth.uid())));
revoke update on public.messages from authenticated;
grant update (read_at) on public.messages to authenticated;

create table public.member_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  feed_sort text not null default 'recent' check (feed_sort in ('recent')),
  profile_visibility text not null default 'connections' check (profile_visibility in ('connections')),
  message_permissions text not null default 'connections' check (message_permissions in ('connections')),
  updated_at timestamptz not null default now()
);
alter table public.member_preferences enable row level security;
grant select, insert, update on public.member_preferences to authenticated;
create policy "Members manage their own preferences" on public.member_preferences
for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The RPC creates a conversation only for an already-approved, unblocked connection.
create or replace function private.create_conectida_conversation(p_other_user uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_conversation uuid;
begin
  if v_me is null or p_other_user is null or p_other_user = v_me then
    raise exception 'Invalid conversation participant';
  end if;
  if not exists (
    select 1 from public.connection_requests cr
    where cr.status = 'accepted'
      and ((cr.requester_id = v_me and cr.recipient_id = p_other_user)
        or (cr.recipient_id = v_me and cr.requester_id = p_other_user))
  ) then raise exception 'Messaging is available to accepted connections only'; end if;
  if exists (select 1 from public.user_blocks b where (b.blocker_id = v_me and b.blocked_id = p_other_user) or (b.blocker_id = p_other_user and b.blocked_id = v_me)) then
    raise exception 'This conversation is unavailable';
  end if;
  select mine.conversation_id into v_conversation
  from public.conversation_members mine
  join public.conversation_members other on other.conversation_id = mine.conversation_id
  where mine.user_id = v_me and other.user_id = p_other_user
  limit 1;
  if v_conversation is not null then return v_conversation; end if;
  insert into public.conversations(created_by) values (v_me) returning id into v_conversation;
  insert into public.conversation_members(conversation_id,user_id) values (v_conversation,v_me),(v_conversation,p_other_user);
  return v_conversation;
end;
$$;
revoke all on function private.create_conectida_conversation(uuid) from public, anon, authenticated;
grant execute on function private.create_conectida_conversation(uuid) to authenticated;
create or replace function public.create_conectida_conversation(p_other_user uuid)
returns uuid language sql security invoker set search_path = '' as $$
  select private.create_conectida_conversation(p_other_user);
$$;
revoke all on function public.create_conectida_conversation(uuid) from public, anon;
grant execute on function public.create_conectida_conversation(uuid) to authenticated;


-- Exact-handle lookup returns only minimal profile fields and never bypasses block relationships.
create or replace function private.find_conectida_member(p_username text)
returns table(id uuid, username text, display_name text, account_type text, connection_status text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.account_type,
    case
      when exists (select 1 from public.connection_requests cr where cr.status = 'accepted'
        and ((cr.requester_id = auth.uid() and cr.recipient_id = p.id) or (cr.recipient_id = auth.uid() and cr.requester_id = p.id))) then 'connected'
      when exists (select 1 from public.connection_requests cr where cr.status = 'pending' and cr.requester_id = auth.uid() and cr.recipient_id = p.id) then 'pending_sent'
      when exists (select 1 from public.connection_requests cr where cr.status = 'pending' and cr.requester_id = p.id and cr.recipient_id = auth.uid()) then 'pending_received'
      else 'not_connected'
    end
  from public.profiles p
  where auth.uid() is not null
    and lower(p.username) = lower(btrim(p_username))
    and p.id <> auth.uid()
    and not exists (select 1 from public.user_blocks b where
      (b.blocker_id = auth.uid() and b.blocked_id = p.id)
      or (b.blocker_id = p.id and b.blocked_id = auth.uid()))
  limit 1;
$$;
revoke all on function private.find_conectida_member(text) from public, anon, authenticated;
grant execute on function private.find_conectida_member(text) to authenticated;
create or replace function public.find_conectida_member(p_username text)
returns table(id uuid, username text, display_name text, account_type text, connection_status text)
language sql
stable
security invoker
set search_path = ''
as $$ select * from private.find_conectida_member(p_username); $$;
revoke all on function public.find_conectida_member(text) from public, anon;
grant execute on function public.find_conectida_member(text) to authenticated;


create or replace function private.get_conectida_conversation_partner(p_conversation_id uuid)
returns table(id uuid, username text, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name
  from public.conversation_members mine
  join public.conversation_members other on other.conversation_id = mine.conversation_id and other.user_id <> mine.user_id
  join public.profiles p on p.id = other.user_id
  where mine.conversation_id = p_conversation_id and mine.user_id = auth.uid()
  limit 1;
$$;
revoke all on function private.get_conectida_conversation_partner(uuid) from public, anon, authenticated;
grant execute on function private.get_conectida_conversation_partner(uuid) to authenticated;
create or replace function public.get_conectida_conversation_partner(p_conversation_id uuid)
returns table(id uuid, username text, display_name text)
language sql stable security invoker set search_path = ''
as $$ select * from private.get_conectida_conversation_partner(p_conversation_id); $$;
revoke all on function public.get_conectida_conversation_partner(uuid) from public, anon;
grant execute on function public.get_conectida_conversation_partner(uuid) to authenticated;


-- Enable change streams for tables used by the live inbox, conversation threads and post interactions.
do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['messages','notifications','post_comments','post_reactions'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end $$;


create or replace function private.list_conectida_conversations()
returns table(conversation_id uuid, partner_id uuid, partner_username text, partner_display_name text, last_message text, last_message_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select mine.conversation_id, other.user_id, p.username, p.display_name, latest.body, latest.created_at
  from public.conversation_members mine
  join public.conversation_members other on other.conversation_id = mine.conversation_id and other.user_id <> mine.user_id
  join public.profiles p on p.id = other.user_id
  left join lateral (
    select m.body, m.created_at from public.messages m
    where m.conversation_id = mine.conversation_id
    order by m.created_at desc limit 1
  ) latest on true
  where mine.user_id = auth.uid()
    and auth.uid() is not null
    and not exists (select 1 from public.user_blocks b where
      (b.blocker_id = mine.user_id and b.blocked_id = other.user_id)
      or (b.blocker_id = other.user_id and b.blocked_id = mine.user_id))
  order by coalesce(latest.created_at, now()) desc;
$$;
revoke all on function private.list_conectida_conversations() from public, anon, authenticated;
grant execute on function private.list_conectida_conversations() to authenticated;
create or replace function public.list_conectida_conversations()
returns table(conversation_id uuid, partner_id uuid, partner_username text, partner_display_name text, last_message text, last_message_at timestamptz)
language sql stable security invoker set search_path = ''
as $$ select * from private.list_conectida_conversations(); $$;
revoke all on function public.list_conectida_conversations() from public, anon;
grant execute on function public.list_conectida_conversations() to authenticated;
