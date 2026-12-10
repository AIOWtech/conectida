create or replace function private.is_blocked_between(first_user uuid, second_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = first_user and b.blocked_id = second_user)
       or (b.blocker_id = second_user and b.blocked_id = first_user)
  );
$$;
revoke all on function private.is_blocked_between(uuid, uuid) from public, anon;
grant execute on function private.is_blocked_between(uuid, uuid) to authenticated;
drop policy if exists "Members can block others" on public.user_blocks;
create policy "Members can block others" on public.user_blocks for insert to authenticated with check ((select auth.uid()) = blocker_id);
drop policy if exists "Profiles visible to owner and approved connections" on public.profiles;
create policy "Profiles visible to owner and approved connections" on public.profiles for select to authenticated using (
  ((select auth.uid()) = id
   or exists (select 1 from public.connection_requests cr where cr.status = 'accepted'
     and ((cr.requester_id = (select auth.uid()) and cr.recipient_id = profiles.id)
       or (cr.recipient_id = (select auth.uid()) and cr.requester_id = profiles.id)))
   or exists (select 1 from public.connection_requests cr where cr.status = 'pending'
     and cr.requester_id = profiles.id and cr.recipient_id = (select auth.uid())))
  and not private.is_blocked_between((select auth.uid()), profiles.id)
);
drop policy if exists "Users can read own and accepted connections posts" on public.posts;
create policy "Users can read own and accepted connections posts" on public.posts for select to authenticated using (
  (author_id = (select auth.uid()) or exists (
    select 1 from public.connection_requests cr where cr.status = 'accepted'
      and ((cr.requester_id = (select auth.uid()) and cr.recipient_id = posts.author_id)
        or (cr.recipient_id = (select auth.uid()) and cr.requester_id = posts.author_id))))
  and not private.is_blocked_between((select auth.uid()), posts.author_id)
);
alter table public.member_reports drop constraint member_reports_one_target;
alter table public.member_reports add constraint member_reports_one_target check (
  (target_user_id is not null and target_post_id is null)
  or (target_user_id is null and target_post_id is not null)
  or (target_user_id is null and target_post_id is null)
);