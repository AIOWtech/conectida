-- Opt-in member discovery. Public means discoverable to signed-in Conectida members,
-- not public access to posts, contact details, or private conversations.
alter table public.profiles
  add column public_discoverable boolean not null default false;

create index profiles_discoverable_username_idx
  on public.profiles (lower(username))
  where public_discoverable = true and onboarding_completed = true;

drop policy if exists "Profiles visible to owner and approved connections" on public.profiles;
create policy "Profiles visible to owner connections and opted-in discovery"
on public.profiles for select to authenticated
using (
  (
    (select auth.uid()) = id
    or public_discoverable = true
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
  )
  and not exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = profiles.id)
       or (b.blocker_id = profiles.id and b.blocked_id = (select auth.uid()))
  )
);

create or replace function private.discover_conectida_members(p_query text)
returns table(
  id uuid,
  username text,
  display_name text,
  account_type text,
  headline text,
  avatar_url text,
  website_url text,
  connection_status text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select p.id, p.username, p.display_name, p.account_type,
    coalesce(p.headline, ''), p.avatar_url, coalesce(p.website_url, ''),
    case
      when exists (
        select 1 from public.connection_requests cr
        where cr.status = 'accepted'
          and ((cr.requester_id = auth.uid() and cr.recipient_id = p.id)
            or (cr.recipient_id = auth.uid() and cr.requester_id = p.id))
      ) then 'connected'
      when exists (
        select 1 from public.connection_requests cr
        where cr.status = 'pending' and cr.requester_id = auth.uid() and cr.recipient_id = p.id
      ) then 'pending_sent'
      when exists (
        select 1 from public.connection_requests cr
        where cr.status = 'pending' and cr.requester_id = p.id and cr.recipient_id = auth.uid()
      ) then 'pending_received'
      else 'not_connected'
    end
  from public.profiles p
  where auth.uid() is not null
    and p.public_discoverable = true
    and p.onboarding_completed = true
    and p.id <> auth.uid()
    and length(btrim(coalesce(p_query, ''))) between 2 and 40
    and (
      strpos(lower(coalesce(p.username, '')), lower(btrim(p_query))) > 0
      or strpos(lower(p.display_name), lower(btrim(p_query))) > 0
      or strpos(lower(coalesce(p.headline, '')), lower(btrim(p_query))) > 0
    )
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by lower(p.display_name), lower(p.username)
  limit 30;
$function$;

revoke all on function private.discover_conectida_members(text) from public, anon, authenticated;
grant execute on function private.discover_conectida_members(text) to authenticated;

create or replace function public.discover_conectida_members(p_query text)
returns table(
  id uuid,
  username text,
  display_name text,
  account_type text,
  headline text,
  avatar_url text,
  website_url text,
  connection_status text
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select * from private.discover_conectida_members(p_query);
$function$;
revoke all on function public.discover_conectida_members(text) from public, anon;
grant execute on function public.discover_conectida_members(text) to authenticated;
