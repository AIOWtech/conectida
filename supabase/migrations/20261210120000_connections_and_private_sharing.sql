-- Private connection requests with explicit approval and accepted-connection sharing.
create table public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  recipient_username text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint connection_requests_not_self check (requester_id <> recipient_id),
  constraint connection_requests_unique_pair unique (requester_id, recipient_id)
);
create index connection_requests_recipient_pending_idx on public.connection_requests (recipient_id, created_at desc) where status = 'pending';
create index connection_requests_requester_pending_idx on public.connection_requests (requester_id, created_at desc) where status = 'pending';
create index connection_requests_accepted_pair_idx on public.connection_requests (requester_id, recipient_id) where status = 'accepted';
alter table public.connection_requests enable row level security;
grant select on public.connection_requests to authenticated;
create policy "Participants can view their connection requests"
  on public.connection_requests for select to authenticated
  using ((select auth.uid()) = requester_id or (select auth.uid()) = recipient_id);
drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Profiles visible to owner and approved connections"
  on public.profiles for select to authenticated
  using (
    (select auth.uid()) = id
    or exists (
      select 1 from public.connection_requests cr
      where cr.status = 'accepted'
        and ((cr.requester_id = (select auth.uid()) and cr.recipient_id = profiles.id)
          or (cr.recipient_id = (select auth.uid()) and cr.requester_id = profiles.id))
    )
    or exists (
      select 1 from public.connection_requests cr
      where cr.status = 'pending' and cr.requester_id = profiles.id
        and cr.recipient_id = (select auth.uid())
    )
  );
drop policy if exists "Users can read their own posts" on public.posts;
create policy "Users can read own and accepted connections posts"
  on public.posts for select to authenticated
  using (
    (select auth.uid()) = author_id
    or exists (
      select 1 from public.connection_requests cr
      where cr.status = 'accepted'
        and ((cr.requester_id = (select auth.uid()) and cr.recipient_id = posts.author_id)
          or (cr.recipient_id = (select auth.uid()) and cr.requester_id = posts.author_id))
    )
  );
