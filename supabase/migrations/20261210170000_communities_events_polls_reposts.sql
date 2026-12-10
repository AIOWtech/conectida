-- Richer personal, creator and organisation profile fields.
alter table public.profiles add column headline text not null default '';
alter table public.profiles add constraint profiles_headline_length check (char_length(headline) <= 120);
alter table public.profiles add column website_url text not null default '';
alter table public.profiles add constraint profiles_website_url_format check (
  website_url = '' or (char_length(website_url) <= 250 and website_url ~ '^https://[^[:space:]]+$')
);

-- Conectida expansion: private communities, community discussions, events, polls and reposts.
create table public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 70),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,48}$'),
  description text not null default '' check (char_length(description) <= 1000),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index communities_creator_idx on public.communities(created_by, created_at desc);
alter table public.communities enable row level security;
grant select, insert, update, delete on public.communities to authenticated;
create policy "Members can create communities" on public.communities
for insert to authenticated with check (created_by = (select auth.uid()));
create policy "Community owners can update their communities" on public.communities
for update to authenticated using (created_by = (select auth.uid()))
with check (created_by = (select auth.uid()));
create policy "Community owners can delete their communities" on public.communities
for delete to authenticated using (created_by = (select auth.uid()));

create table public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','moderator','member')),
  status text not null default 'pending' check (status in ('pending','active')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
create index community_members_user_idx on public.community_members(user_id, status, joined_at desc);
alter table public.community_members enable row level security;
grant select, insert, delete on public.community_members to authenticated;
grant update (status) on public.community_members to authenticated;

create or replace function private.is_community_member(p_community_id uuid, p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (select 1 from public.community_members cm
    where cm.community_id = p_community_id and cm.user_id = p_user_id and cm.status = 'active');
$function$;
revoke all on function private.is_community_member(uuid,uuid) from public, anon;
grant execute on function private.is_community_member(uuid,uuid) to authenticated;

create or replace function private.is_community_manager(p_community_id uuid, p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (select 1 from public.community_members cm
    where cm.community_id = p_community_id and cm.user_id = p_user_id
      and cm.status = 'active' and cm.role in ('owner','moderator'));
$function$;
revoke all on function private.is_community_manager(uuid,uuid) from public, anon;
grant execute on function private.is_community_manager(uuid,uuid) to authenticated;
create or replace function private.has_community_membership(p_community_id uuid, p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $function$
  select exists (select 1 from public.community_members cm
    where cm.community_id = p_community_id and cm.user_id = p_user_id);
$function$;
revoke all on function private.has_community_membership(uuid,uuid) from public, anon;
grant execute on function private.has_community_membership(uuid,uuid) to authenticated;
create policy "Community members can view their private communities" on public.communities
for select to authenticated using (
  created_by = (select auth.uid()) or private.has_community_membership(id, (select auth.uid()))
);
create policy "Members can view their own membership and active peers" on public.community_members
for select to authenticated using (
  user_id = (select auth.uid()) or private.is_community_member(community_id, (select auth.uid()))
);
create policy "Members can request to join a community" on public.community_members
for insert to authenticated with check (
  user_id = (select auth.uid()) and role = 'member' and status = 'pending'
);
create policy "Community owners and moderators can review membership" on public.community_members
for update to authenticated using (private.is_community_manager(community_id, (select auth.uid())))
with check (private.is_community_manager(community_id, (select auth.uid())));
create policy "Members can leave or cancel a join request" on public.community_members
for delete to authenticated using (user_id = (select auth.uid()) and role <> 'owner');

create or replace function private.add_community_creator()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
  insert into public.community_members(community_id,user_id,role,status)
  values (new.id,new.created_by,'owner','active');
  return new;
end;
$function$;
revoke all on function private.add_community_creator() from public, anon, authenticated;
create trigger community_creator_membership after insert on public.communities
for each row execute function private.add_community_creator();

create table public.community_discussions (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index community_discussions_feed_idx on public.community_discussions(community_id, created_at desc);
alter table public.community_discussions enable row level security;
grant select, insert, delete on public.community_discussions to authenticated;
grant update (body) on public.community_discussions to authenticated;
create policy "Active community members can read discussions" on public.community_discussions
for select to authenticated using (private.is_community_member(community_id, (select auth.uid())));
create policy "Active community members can start discussions" on public.community_discussions
for insert to authenticated with check (author_id = (select auth.uid()) and private.is_community_member(community_id, (select auth.uid())));
create policy "Authors can edit their discussions" on public.community_discussions
for update to authenticated using (author_id = (select auth.uid()))
with check (author_id = (select auth.uid()));
create policy "Authors can delete their discussions" on public.community_discussions
for delete to authenticated using (author_id = (select auth.uid()));

create table public.community_events (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location_label text not null default '' check (char_length(location_label) <= 160),
  created_at timestamptz not null default now(),
  constraint community_event_time check (ends_at is null or ends_at > starts_at)
);
create index community_events_upcoming_idx on public.community_events(community_id, starts_at);
alter table public.community_events enable row level security;
grant select, insert, delete on public.community_events to authenticated;
grant update (title,description,starts_at,ends_at,location_label) on public.community_events to authenticated;
create policy "Active community members can view events" on public.community_events
for select to authenticated using (private.is_community_member(community_id, (select auth.uid())));
create policy "Active community members can create events" on public.community_events
for insert to authenticated with check (created_by = (select auth.uid()) and private.is_community_member(community_id, (select auth.uid())));
create policy "Event creators can update their events" on public.community_events
for update to authenticated using (created_by = (select auth.uid()))
with check (created_by = (select auth.uid()));
create policy "Event creators can delete their events" on public.community_events
for delete to authenticated using (created_by = (select auth.uid()));

create table public.community_event_rsvps (
  event_id uuid not null references public.community_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  response text not null check (response in ('going','interested')),
  updated_at timestamptz not null default now(),
  primary key (event_id,user_id)
);
alter table public.community_event_rsvps enable row level security;
grant select, insert, delete on public.community_event_rsvps to authenticated;
grant update (response) on public.community_event_rsvps to authenticated;
create policy "Community members can see event responses" on public.community_event_rsvps
for select to authenticated using (exists (
  select 1 from public.community_events e
  where e.id = event_id and private.is_community_member(e.community_id, (select auth.uid()))
));
create policy "Members can RSVP to community events" on public.community_event_rsvps
for insert to authenticated with check (user_id = (select auth.uid()) and exists (
  select 1 from public.community_events e
  where e.id = event_id and private.is_community_member(e.community_id, (select auth.uid()))
));
create policy "Members can change their own RSVP" on public.community_event_rsvps
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy "Members can remove their RSVP" on public.community_event_rsvps
for delete to authenticated using (user_id = (select auth.uid()));

create table public.post_polls (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null unique references public.posts(id) on delete cascade,
  question text not null check (char_length(btrim(question)) between 3 and 180),
  closes_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.post_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.post_polls(id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 100),
  unique (poll_id,id)
);
create table public.post_poll_votes (
  poll_id uuid not null references public.post_polls(id) on delete cascade,
  option_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id,user_id),
  foreign key (poll_id,option_id) references public.post_poll_options(poll_id,id) on delete cascade
);
alter table public.post_polls enable row level security;
alter table public.post_poll_options enable row level security;
alter table public.post_poll_votes enable row level security;
grant select, insert, update, delete on public.post_polls, public.post_poll_options, public.post_poll_votes to authenticated;
create policy "Polls follow post visibility" on public.post_polls for select to authenticated
using (exists (select 1 from public.posts p where p.id = post_id));
create policy "Authors can create polls on their posts" on public.post_polls for insert to authenticated
with check (exists (select 1 from public.posts p where p.id = post_id and p.author_id = (select auth.uid())));
create policy "Poll options follow poll visibility" on public.post_poll_options for select to authenticated
using (exists (select 1 from public.post_polls pp join public.posts p on p.id = pp.post_id where pp.id = poll_id));
create policy "Post authors can manage poll options" on public.post_poll_options for insert to authenticated
with check (exists (select 1 from public.post_polls pp join public.posts p on p.id = pp.post_id where pp.id = poll_id and p.author_id = (select auth.uid())));
create policy "Poll votes follow post visibility" on public.post_poll_votes for select to authenticated
using (exists (select 1 from public.post_polls pp join public.posts p on p.id = pp.post_id where pp.id = poll_id));
create policy "Members can vote once on visible polls" on public.post_poll_votes for insert to authenticated
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.post_polls pp join public.posts p on p.id = pp.post_id
  where pp.id = poll_id and (pp.closes_at is null or pp.closes_at > now())
));

create table public.post_reposts (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (post_id,user_id)
);
create index post_reposts_user_idx on public.post_reposts(user_id,created_at desc);
alter table public.post_reposts enable row level security;
grant select, insert, delete on public.post_reposts to authenticated;
create policy "Reposts follow original post visibility" on public.post_reposts for select to authenticated
using (exists (select 1 from public.posts p where p.id = post_id));
create policy "Members can repost visible posts" on public.post_reposts for insert to authenticated
with check (user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy "Members can remove their reposts" on public.post_reposts for delete to authenticated
using (user_id = (select auth.uid()));

-- Join requests use a shared exact slug; no public community directory is exposed.
create or replace function private.request_community_join(p_slug text)
returns uuid language plpgsql security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_community uuid;
begin
  if v_user is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  select id into v_community from public.communities where slug = lower(btrim(p_slug)) limit 1;
  if v_community is null then raise exception 'No community found for that invite slug'; end if;
  insert into public.community_members(community_id,user_id,role,status)
  values (v_community,v_user,'member','pending')
  on conflict (community_id,user_id) do nothing;
  return v_community;
end;
$function$;
revoke all on function private.request_community_join(text) from public, anon, authenticated;
grant execute on function private.request_community_join(text) to authenticated;
create or replace function public.request_community_join(p_slug text)
returns uuid language sql security invoker set search_path = ''
as $function$ select private.request_community_join(p_slug); $function$;
revoke all on function public.request_community_join(text) from public, anon;
grant execute on function public.request_community_join(text) to authenticated;

create or replace function private.list_community_join_requests(p_community_id uuid)
returns table(user_id uuid, username text, display_name text, requested_at timestamptz)
language sql stable security definer set search_path = ''
as $function$
  select cm.user_id, p.username, p.display_name, cm.joined_at
  from public.community_members cm
  join public.profiles p on p.id = cm.user_id
  where cm.community_id = p_community_id and cm.status = 'pending'
    and private.is_community_manager(p_community_id, auth.uid())
  order by cm.joined_at asc;
$function$;
revoke all on function private.list_community_join_requests(uuid) from public, anon, authenticated;
grant execute on function private.list_community_join_requests(uuid) to authenticated;
create or replace function public.list_community_join_requests(p_community_id uuid)
returns table(user_id uuid, username text, display_name text, requested_at timestamptz)
language sql stable security invoker set search_path = ''
as $function$ select * from private.list_community_join_requests(p_community_id); $function$;
revoke all on function public.list_community_join_requests(uuid) from public, anon;
grant execute on function public.list_community_join_requests(uuid) to authenticated;
