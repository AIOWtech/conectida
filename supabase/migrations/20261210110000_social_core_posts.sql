create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_body_length check (char_length(btrim(body)) between 1 and 3000)
);

create index posts_author_created_idx
  on public.posts (author_id, created_at desc);

alter table public.posts enable row level security;

grant select, insert, update, delete on public.posts to authenticated;

create policy "Users can read their own posts"
  on public.posts for select to authenticated
  using ((select auth.uid()) = author_id);

create policy "Users can publish their own posts"
  on public.posts for insert to authenticated
  with check ((select auth.uid()) = author_id);

create policy "Users can edit their own posts"
  on public.posts for update to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

create policy "Users can delete their own posts"
  on public.posts for delete to authenticated
  using ((select auth.uid()) = author_id);

create trigger posts_set_updated_at
before update on public.posts
for each row execute function private.set_updated_at();
