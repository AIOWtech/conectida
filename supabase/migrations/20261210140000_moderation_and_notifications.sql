-- Combined release: private notifications and moderator-only report handling.
create table public.conectida_moderators (user_id uuid primary key references auth.users(id) on delete cascade, granted_at timestamptz not null default now());
alter table public.conectida_moderators enable row level security;
revoke all on public.conectida_moderators from anon, authenticated;
create or replace function private.is_conectida_moderator()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.conectida_moderators m where m.user_id = auth.uid()); $$;
revoke all on function private.is_conectida_moderator() from public, anon;
grant execute on function private.is_conectida_moderator() to authenticated;

create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 kind text not null check (kind in ('connection_request','connection_accepted','report_update')),
 title text not null check (char_length(title) <= 120), body text not null check (char_length(body) <= 300),
 href text not null default '/connections' check (href in ('/connections','/profile','/home','/moderation')),
 read_at timestamptz, created_at timestamptz not null default now()
);
create index notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index notifications_unread_idx on public.notifications(user_id) where read_at is null;
alter table public.notifications enable row level security;
grant select on public.notifications to authenticated;
create policy "Members can read their notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));

create table public.moderation_events (
 id uuid primary key default gen_random_uuid(), report_id uuid references public.member_reports(id) on delete set null,
 moderator_id uuid not null references auth.users(id) on delete restrict,
 action text not null check (action in ('reviewing','dismissed','resolved','post_removed')),
 note text not null default '' check (char_length(note) <= 500), created_at timestamptz not null default now()
);
create index moderation_events_report_idx on public.moderation_events(report_id, created_at desc);
alter table public.moderation_events enable row level security;
grant select on public.moderation_events to authenticated;
create policy "Moderators can read moderation history" on public.moderation_events for select to authenticated using ((select private.is_conectida_moderator()));

alter table public.posts add column if not exists moderation_status text not null default 'active' check (moderation_status in ('active','removed'));
drop policy if exists "Users can read own and accepted connections posts" on public.posts;
create policy "Users can read own and accepted connections posts" on public.posts for select to authenticated using (
 (author_id = (select auth.uid()) or (moderation_status = 'active' and exists (
   select 1 from public.connection_requests cr where cr.status='accepted'
   and ((cr.requester_id=(select auth.uid()) and cr.recipient_id=posts.author_id) or (cr.recipient_id=(select auth.uid()) and cr.requester_id=posts.author_id))
 )) or (select private.is_conectida_moderator()))
 and not private.is_blocked_between((select auth.uid()),posts.author_id)
);
drop policy if exists "Profiles visible to owner and approved connections" on public.profiles;
create policy "Profiles visible to owner and approved connections" on public.profiles for select to authenticated using (
 ((select auth.uid())=id or exists (select 1 from public.connection_requests cr where cr.status='accepted' and ((cr.requester_id=(select auth.uid()) and cr.recipient_id=profiles.id) or (cr.recipient_id=(select auth.uid()) and cr.requester_id=profiles.id)))
 or exists (select 1 from public.connection_requests cr where cr.status='pending' and cr.requester_id=profiles.id and cr.recipient_id=(select auth.uid()))
 or (select private.is_conectida_moderator()))
 and (private.is_conectida_moderator() or not private.is_blocked_between((select auth.uid()),profiles.id))
);
create policy "Moderators can review reports" on public.member_reports for select to authenticated using ((select private.is_conectida_moderator()));

create or replace function private.notify_connection_changes()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_name text;
begin
 if tg_op='INSERT' and new.status='pending' then
  select coalesce(p.display_name,p.username,'A Conectida member') into actor_name from public.profiles p where p.id=new.requester_id;
  insert into public.notifications(user_id,actor_id,kind,title,body,href) values(new.recipient_id,new.requester_id,'connection_request','New connection request',coalesce(actor_name,'A member') || ' sent you a connection request.','/connections');
 elsif tg_op='UPDATE' and old.status='pending' and new.status='accepted' then
  select coalesce(p.display_name,p.username,'A Conectida member') into actor_name from public.profiles p where p.id=new.recipient_id;
  insert into public.notifications(user_id,actor_id,kind,title,body,href) values(new.requester_id,new.recipient_id,'connection_accepted','Connection request accepted',coalesce(actor_name,'A member') || ' accepted your connection request.','/connections');
 end if;
 return new;
end; $$;
revoke all on function private.notify_connection_changes() from public,anon,authenticated;
create trigger connection_request_notifications after insert or update of status on public.connection_requests for each row execute function private.notify_connection_changes();
