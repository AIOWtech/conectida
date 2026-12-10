drop policy if exists "Moderators can review reports" on public.member_reports;
drop policy if exists "Members can view their own reports" on public.member_reports;
create policy "Members and moderators can view reports" on public.member_reports
for select to authenticated using ((select auth.uid()) = reporter_id or (select private.is_conectida_moderator()));
drop policy if exists "Moderators can update reported posts" on public.posts;
create index if not exists moderation_events_moderator_idx on public.moderation_events(moderator_id,created_at desc);
create index if not exists notifications_actor_idx on public.notifications(actor_id) where actor_id is not null;
