-- Enforce the verified-account messaging rule at the database boundary.
-- Free -> Free: allowed. Verified -> Free/Verified: allowed.
-- Free -> Verified: blocked for direct conversations, including existing threads.
-- Group conversations retain their existing behavior.

create or replace function create_direct_conversation(other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  cid uuid;
  pref text;
  sender_verified boolean := false;
  recipient_verified boolean := false;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if other is null or other = me then raise exception 'You cannot message yourself'; end if;

  select coalesce(is_verified, false) into sender_verified
  from profiles where id = me;
  select coalesce(is_verified, false) into recipient_verified
  from profiles where id = other;

  if not found then
    raise exception 'This account is not available';
  end if;

  if not sender_verified and recipient_verified then
    raise exception 'Free accounts cannot message verified accounts. Upgrade to Premium to send this message.';
  end if;

  if is_blocked_between(me, other) or exists (
    select 1 from blocks
    where blocker_id = other and blocked_id = me and kind = 'restrict'
  ) then
    raise exception 'You cannot message this person';
  end if;

  select cm1.conversation_id into cid
  from conversation_members cm1
  join conversation_members cm2
    on cm2.conversation_id = cm1.conversation_id and cm2.user_id = other
  join conversations c on c.id = cm1.conversation_id and c.is_group = false
  where cm1.user_id = me
  limit 1;
  if cid is not null then return cid; end if;

  select allow_messages_from into pref
  from user_preferences where user_id = other;
  if pref = 'nobody' or (pref = 'connections' and not are_connected(me, other)) then
    raise exception 'This person is not accepting messages from you';
  end if;

  insert into conversations (is_group, created_by) values (false, me) returning id into cid;
  insert into conversation_members (conversation_id, user_id, role)
  values (cid, me, 'member'), (cid, other, 'member');
  return cid;
end;
$$;

drop policy if exists messages_insert on messages;
create policy messages_insert on messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and is_conversation_member(conversation_id)
  and (
    exists (
      select 1 from conversations c
      where c.id = messages.conversation_id and c.is_group = true
    )
    or coalesce((select p.is_verified from profiles p where p.id = auth.uid()), false)
    or not exists (
      select 1
      from conversation_members cm
      join profiles recipient on recipient.id = cm.user_id
      where cm.conversation_id = messages.conversation_id
        and cm.user_id <> auth.uid()
        and recipient.is_verified = true
    )
  )
);

comment on policy messages_insert on messages is
'Allows Free users to message Free users; only verified users may send direct messages to verified recipients. Group messaging is unchanged.';
