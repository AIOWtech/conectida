create policy "Moderators can view moderator roster" on public.conectida_moderators for select to authenticated using ((select private.is_conectida_moderator()));
grant select on public.conectida_moderators to authenticated;
create or replace function private.moderate_member_report(report_id uuid, decision text, moderator_note text default '')
returns void language plpgsql security definer set search_path = ''
as $$
declare target_report public.member_reports%rowtype;
begin
 if not private.is_conectida_moderator() then raise exception 'Moderator access required' using errcode='42501'; end if;
 if decision not in ('reviewing','dismissed','resolved','post_removed') then raise exception 'Invalid moderation decision'; end if;
 select * into target_report from public.member_reports where id=report_id for update;
 if not found then raise exception 'Report not found'; end if;
 if decision='post_removed' then
  if target_report.target_post_id is null then raise exception 'This report is not about a post'; end if;
  update public.posts set moderation_status='removed' where id=target_report.target_post_id;
  update public.member_reports set status='resolved' where id=report_id;
 else update public.member_reports set status=decision where id=report_id; end if;
 insert into public.moderation_events(report_id,moderator_id,action,note) values(report_id,auth.uid(),decision,left(coalesce(moderator_note,''),500));
 insert into public.notifications(user_id,kind,title,body,href) values(target_report.reporter_id,'report_update','Report reviewed',
  case when decision='dismissed' then 'Your report was reviewed and closed.' when decision='post_removed' then 'Your report was reviewed and the reported post was removed.' when decision='resolved' then 'Your report was reviewed and resolved.' else 'Your report is now being reviewed.' end,'/profile');
end; $$;
revoke all on function private.moderate_member_report(uuid,text,text) from public,anon;
grant execute on function private.moderate_member_report(uuid,text,text) to authenticated;
drop function public.moderate_member_report(uuid,text,text);
create function public.moderate_member_report(report_id uuid, decision text, moderator_note text default '')
returns void language sql security invoker set search_path = ''
as $$ select private.moderate_member_report(report_id,decision,moderator_note); $$;
revoke all on function public.moderate_member_report(uuid,text,text) from public,anon;
grant execute on function public.moderate_member_report(uuid,text,text) to authenticated;
