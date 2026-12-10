-- Conectida safety controls: blocking and private member reports.
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles add constraint profiles_bio_length check (char_length(bio) <= 500);

create table public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self check (blocker_id <> blocked_id)
);
create index user_blocks_blocked_idx on public.user_blocks(blocked_id, blocker_id);
alter table public.user_blocks enable row level security;
grant select, insert, delete on public.user_blocks to authenticated;
create policy "Members can view their own blocks" on public.user_blocks for select to authenticated using ((select auth.uid()) = blocker_id);
create policy "Members can block others" on public.user_blocks for insert to authenticated with check (
  (select auth.uid()) = blocker_id
  and not exists (select 1 from public.user_blocks b where b.blocker_id = blocked_id and b.blocked_id = (select auth.uid()))
);
create policy "Members can unblock others" on public.user_blocks for delete to authenticated using ((select auth.uid()) = blocker_id);

create table public.member_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_user_id uuid references auth.users(id) on delete set null,
  target_post_id uuid references public.posts(id) on delete set null,
  reason text not null check (reason in ('spam','harassment','hate','impersonation','unsafe_content','other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  constraint member_reports_one_target check ((target_user_id is not null and target_post_id is null) or (target_user_id is null and target_post_id is not null)),
  constraint member_reports_not_self check (target_user_id is null or target_user_id <> reporter_id)
);
create index member_reports_status_created_idx on public.member_reports(status, created_at);
create index member_reports_reporter_idx on public.member_reports(reporter_id, created_at desc);
alter table public.member_reports enable row level security;
grant select, insert on public.member_reports to authenticated;
create policy "Members can submit reports" on public.member_reports for insert to authenticated with check (
  (select auth.uid()) = reporter_id and (
    (target_user_id is not null and exists (select 1 from public.profiles p where p.id = target_user_id))
    or (target_post_id is not null and exists (select 1 from public.posts p where p.id = target_post_id))
  )
);
create policy "Members can view their own reports" on public.member_reports for select to authenticated using ((select auth.uid()) = reporter_id);

create or replace function private.cleanup_blocked_relationships()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.connection_requests cr
   where (cr.requester_id = new.blocker_id and cr.recipient_id = new.blocked_id)
      or (cr.requester_id = new.blocked_id and cr.recipient_id = new.blocker_id);
  return new;
end;
$$;
revoke all on function private.cleanup_blocked_relationships() from public, anon, authenticated;
drop trigger if exists user_blocks_cleanup_relationships on public.user_blocks;
create trigger user_blocks_cleanup_relationships after insert on public.user_blocks for each row execute function private.cleanup_blocked_relationships();

drop policy if exists "Profiles visible to owner and approved connections" on public.profiles;
create policy "Profiles visible to owner and approved connections" on public.profiles for select to authenticated using (
  ((select auth.uid()) = id
   or exists (select 1 from public.connection_requests cr where cr.status = 'accepted'
     and ((cr.requester_id = (select auth.uid()) and cr.recipient_id = profiles.id)
       or (cr.recipient_id = (select auth.uid()) and cr.requester_id = profiles.id)))
   or exists (select 1 from public.connection_requests cr where cr.status = 'pending'
     and cr.requester_id = profiles.id and cr.recipient_id = (select auth.uid())))
  and not exists (select 1 from public.user_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = profiles.id)
       or (b.blocker_id = profiles.id and b.blocked_id = (select auth.uid())))
);
drop policy if exists "Users can read own and accepted connections posts" on public.posts;
create policy "Users can read own and accepted connections posts" on public.posts for select to authenticated using (
  (author_id = (select auth.uid()) or exists (
    select 1 from public.connection_requests cr where cr.status = 'accepted'
      and ((cr.requester_id = (select auth.uid()) and cr.recipient_id = posts.author_id)
        or (cr.recipient_id = (select auth.uid()) and cr.requester_id = posts.author_id))))
  and not exists (select 1 from public.user_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = posts.author_id)
       or (b.blocker_id = posts.author_id and b.blocked_id = (select auth.uid())))
);
drop policy if exists "Participants can view their connection requests" on public.connection_requests;
create policy "Participants can view their connection requests" on public.connection_requests for select to authenticated using (
  ((select auth.uid()) = requester_id or (select auth.uid()) = recipient_id)
  and not exists (select 1 from public.user_blocks b
    where (b.blocker_id = requester_id and b.blocked_id = recipient_id)
       or (b.blocker_id = recipient_id and b.blocked_id = requester_id))
);

create or replace function private.request_connection_by_username(target_username text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  target_user_id uuid;
  clean_username text := lower(trim(coalesce(target_username, '')));
  pending_count integer;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if clean_username !~ '^[a-z0-9_]{3,24}$' then return; end if;
  select p.id into target_user_id from public.profiles p where p.username = clean_username and p.onboarding_completed = true;
  if target_user_id is null or target_user_id = current_user_id then return; end if;
  if exists (select 1 from public.user_blocks b where (b.blocker_id = current_user_id and b.blocked_id = target_user_id) or (b.blocker_id = target_user_id and b.blocked_id = current_user_id)) then return; end if;
  if exists (select 1 from public.connection_requests cr where cr.status = 'accepted'
    and ((cr.requester_id = current_user_id and cr.recipient_id = target_user_id) or (cr.requester_id = target_user_id and cr.recipient_id = current_user_id))) then return; end if;
  if exists (select 1 from public.connection_requests cr where cr.requester_id = target_user_id and cr.recipient_id = current_user_id and cr.status = 'pending') then return; end if;
  select count(*) into pending_count from public.connection_requests cr where cr.requester_id = current_user_id and cr.status = 'pending';
  if pending_count >= 20 then raise exception 'You have reached the limit of pending requests. Wait for some responses first.'; end if;
  insert into public.connection_requests (requester_id, recipient_id, recipient_username) values (current_user_id, target_user_id, clean_username)
  on conflict (requester_id, recipient_id) do update set status = 'pending', recipient_username = excluded.recipient_username, created_at = now(), updated_at = now(), responded_at = null
  where public.connection_requests.status = 'declined' and public.connection_requests.updated_at < now() - interval '7 days';
end;
$$;
revoke all on function private.request_connection_by_username(text) from public, anon;
grant execute on function private.request_connection_by_username(text) to authenticated;
