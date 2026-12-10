-- Put privileged request operations in the non-exposed private schema.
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
  select p.id into target_user_id from public.profiles p
    where p.username = clean_username and p.onboarding_completed = true;
  if target_user_id is null or target_user_id = current_user_id then return; end if;
  if exists (select 1 from public.connection_requests cr where cr.status = 'accepted'
    and ((cr.requester_id = current_user_id and cr.recipient_id = target_user_id)
      or (cr.requester_id = target_user_id and cr.recipient_id = current_user_id))) then return; end if;
  if exists (select 1 from public.connection_requests cr where cr.requester_id = target_user_id
    and cr.recipient_id = current_user_id and cr.status = 'pending') then return; end if;
  select count(*) into pending_count from public.connection_requests cr
    where cr.requester_id = current_user_id and cr.status = 'pending';
  if pending_count >= 20 then raise exception 'You have reached the limit of pending requests. Wait for some responses first.'; end if;
  insert into public.connection_requests (requester_id, recipient_id, recipient_username)
    values (current_user_id, target_user_id, clean_username)
    on conflict (requester_id, recipient_id) do update
      set status = 'pending', recipient_username = excluded.recipient_username,
          created_at = now(), updated_at = now(), responded_at = null
      where public.connection_requests.status = 'declined'
        and public.connection_requests.updated_at < now() - interval '7 days';
end;
$$;
create or replace function private.respond_to_connection_request(request_id uuid, decision text)
returns void language plpgsql security definer set search_path = ''
as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if decision not in ('accept', 'decline') then raise exception 'Invalid request action'; end if;
  update public.connection_requests set status = case when decision = 'accept' then 'accepted' else 'declined' end,
    updated_at = now(), responded_at = now()
    where id = request_id and recipient_id = current_user_id and status = 'pending';
  if not found then raise exception 'This request is no longer available.'; end if;
end;
$$;
create or replace function private.cancel_connection_request(request_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare current_user_id uuid := auth.uid();
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  delete from public.connection_requests where id = request_id
    and requester_id = current_user_id and status = 'pending';
  if not found then raise exception 'This request is no longer available.'; end if;
end;
$$;
grant usage on schema private to authenticated;
revoke all on function private.request_connection_by_username(text) from public, anon;
revoke all on function private.respond_to_connection_request(uuid, text) from public, anon;
revoke all on function private.cancel_connection_request(uuid) from public, anon;
grant execute on function private.request_connection_by_username(text) to authenticated;
grant execute on function private.respond_to_connection_request(uuid, text) to authenticated;
grant execute on function private.cancel_connection_request(uuid) to authenticated;
create or replace function public.request_connection_by_username(target_username text)
returns void language sql security invoker set search_path = ''
as $$ select private.request_connection_by_username(target_username); $$;
create or replace function public.respond_to_connection_request(request_id uuid, decision text)
returns void language sql security invoker set search_path = ''
as $$ select private.respond_to_connection_request(request_id, decision); $$;
create or replace function public.cancel_connection_request(request_id uuid)
returns void language sql security invoker set search_path = ''
as $$ select private.cancel_connection_request(request_id); $$;
revoke all on function public.request_connection_by_username(text) from public, anon;
revoke all on function public.respond_to_connection_request(uuid, text) from public, anon;
revoke all on function public.cancel_connection_request(uuid) from public, anon;
grant execute on function public.request_connection_by_username(text) to authenticated;
grant execute on function public.respond_to_connection_request(uuid, text) to authenticated;
grant execute on function public.cancel_connection_request(uuid) to authenticated;
