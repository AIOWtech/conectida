revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
grant update on public.member_reports to authenticated;
create policy "Moderators can update report status" on public.member_reports for update to authenticated using ((select private.is_conectida_moderator())) with check ((select private.is_conectida_moderator()));
create policy "Moderators can update reported posts" on public.posts for update to authenticated using ((select private.is_conectida_moderator())) with check ((select private.is_conectida_moderator()));
create or replace function public.is_conectida_moderator()
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.is_conectida_moderator(); $$;
revoke all on function public.is_conectida_moderator() from public,anon;
grant execute on function public.is_conectida_moderator() to authenticated;
