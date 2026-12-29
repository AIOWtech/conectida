-- Enforce verified-account messaging permissions at the database boundary.
-- Free -> Free: allowed. Verified -> Free/Verified: allowed.
-- Free -> Verified: blocked for direct conversations, including existing threads.
-- Group conversations retain their existing behavior.

create schema if not exists private;

create or replace function private.current_user_is_verified()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select p.is_verified from public.profiles p where p.id = (select auth.uid())), false);
$$;

create or replace function private.conversation_has_verified_recipient(p_conversation_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.conversations c
    join public.conversation_members cm on cm.conversation_id = c.id
    join public.profiles p on p.id = cm.user_id
    where c.id = p_conversation_id
      and c.is_group = false
      and cm.user_id <> (select auth.uid())
      and p.is_verified = true
  );
$$;

revoke all on function private.current_user_is_verified() from public, anon;
revoke all on function private.conversation_has_verified_recipient(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.current_user_is_verified() to authenticated;
grant execute on function private.conversation_has_verified_recipient(uuid) to authenticated;

create or replace function public.create_direct_conversation(other uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  cid uuid;
  pref text;
  sender_verified boolean := false;
  recipient_verified boolean := false;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if other is null or other = me then raise exception 'You cannot message yourself'; end if;

  select coalesce(p.is_verified, false) into sender_verified
  from public.profiles p where p.id = me;

  select coalesce(p.is_verified, false) into recipient_verified
  from public.profiles p where p.id = other;

  if not found then raise exception 'This account is not available'; end if;

  if not sender_verified and recipient_verified then
    raise exception 'Free accounts cannot message verified accounts. Upgrade to Premium to send this message.';
  end if;

  if public.is_blocked_between(me, other) or exists (
    select 1 from public.blocks b
    where b.blocker_id = other and b.blocked_id = me and b.kind = 'restrict'
  ) then
    raise exception 'You cannot message this person';
  end if;

  select cm1.conversation_id into cid
  from public.conversation_members cm1
  join public.conversation_members cm2 on cm2.conversation_id = cm1.conversation_id and cm2.user_id = other
  join public.conversations c on c.id = cm1.conversation_id and c.is_group = false
  where cm1.user_id = me
  limit 1;
  if cid is not null then return cid; end if;

  select up.allow_messages_from into pref
  from public.user_preferences up where up.user_id = other;
  if pref = 'nobody' or (pref = 'connections' and not public.are_connected(me, other)) then
    raise exception 'This person is not accepting messages from you';
  end if;

  insert into public.conversations (is_group, created_by) values (false, me) returning id into cid;
  insert into public.conversation_members (conversation_id, user_id, role)
  values (cid, me, 'member'), (cid, other, 'member');
  return cid;
end;
$$;

revoke all on function public.create_direct_conversation(uuid) from public, anon;
grant execute on function public.create_direct_conversation(uuid) to authenticated;

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and public.is_conversation_member(conversation_id)
  and (
    exists (select 1 from public.conversations c where c.id = messages.conversation_id and c.is_group = true)
    or (select private.current_user_is_verified())
    or not (select private.conversation_has_verified_recipient(messages.conversation_id))
  )
);

comment on policy messages_insert on public.messages is
'Free accounts may message Free accounts. Only verified accounts may send direct messages to verified recipients. Group messaging is unchanged.';
