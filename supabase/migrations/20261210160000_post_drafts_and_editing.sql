create table public.post_drafts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now(),
  constraint post_drafts_body_length check (char_length(body) <= 3000)
);
alter table public.post_drafts enable row level security;
grant select, insert, update, delete on public.post_drafts to authenticated;
create policy "Members manage their own post draft"
on public.post_drafts for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create trigger post_drafts_set_updated_at
before update on public.post_drafts
for each row execute function private.set_updated_at();

create index if not exists posts_author_updated_idx
on public.posts(author_id, updated_at desc);
