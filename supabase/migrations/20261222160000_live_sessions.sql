create table if not exists public.live_sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  room_name text not null unique,
  status text not null default 'live' check (status in ('live', 'ended')),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists live_sessions_status_created_idx on public.live_sessions(status, created_at desc);
alter table public.live_sessions enable row level security;
drop policy if exists "Signed-in users can view live sessions" on public.live_sessions;
create policy "Signed-in users can view live sessions" on public.live_sessions
  for select to authenticated using (
    host_id = auth.uid() or (
      status = 'live' and exists (
        select 1 from public.connections c
        where c.status = 'accepted'
          and ((c.requester_id = auth.uid() and c.addressee_id = live_sessions.host_id)
            or (c.addressee_id = auth.uid() and c.requester_id = live_sessions.host_id))
      )
    )
  );
drop policy if exists "Users can create their own live sessions" on public.live_sessions;
create policy "Users can create their own live sessions" on public.live_sessions
  for insert to authenticated with check (host_id = auth.uid() and status = 'live');
drop policy if exists "Hosts can end their live sessions" on public.live_sessions;
create policy "Hosts can end their live sessions" on public.live_sessions
  for update to authenticated using (host_id = auth.uid()) with check (host_id = auth.uid());
