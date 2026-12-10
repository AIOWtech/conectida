-- Conectida identity, profile, and interest foundation
create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default '',
  bio text not null default '' check (char_length(bio) <= 280),
  avatar_url text,
  account_type text not null default 'personal'
    check (account_type in ('personal', 'creator', 'organisation')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format
    check (username is null or username ~ '^[a-z0-9_]{3,24}$')
);

create index profiles_username_lower_idx on public.profiles (lower(username));

create table public.fields (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.interests (
  id uuid primary key default gen_random_uuid(),
  field_id uuid not null references public.fields(id) on delete cascade,
  slug text not null,
  name text not null,
  created_at timestamptz not null default now(),
  unique (field_id, slug),
  unique (field_id, name)
);

create index interests_field_id_idx on public.interests(field_id);

create table public.profile_interests (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  interest_id uuid not null references public.interests(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, interest_id)
);

create index profile_interests_interest_id_idx on public.profile_interests(interest_id);

alter table public.profiles enable row level security;
alter table public.fields enable row level security;
alter table public.interests enable row level security;
alter table public.profile_interests enable row level security;

grant select on public.profiles to authenticated;
grant update (username, display_name, bio, avatar_url, account_type, onboarding_completed, updated_at)
  on public.profiles to authenticated;
grant select on public.fields, public.interests to anon, authenticated;
grant select, insert, delete on public.profile_interests to authenticated;

create policy "Authenticated users can view profiles"
  on public.profiles for select to authenticated using (true);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Fields are readable by everyone"
  on public.fields for select to anon, authenticated using (true);
create policy "Interests are readable by everyone"
  on public.interests for select to anon, authenticated using (true);

create policy "Users can view their own interests"
  on public.profile_interests for select to authenticated
  using ((select auth.uid()) = profile_id);
create policy "Users can add their own interests"
  on public.profile_interests for insert to authenticated
  with check ((select auth.uid()) = profile_id);
create policy "Users can remove their own interests"
  on public.profile_interests for delete to authenticated
  using ((select auth.uid()) = profile_id);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

create function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'New member')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_auth_user() from public, anon, authenticated;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_auth_user();

insert into public.fields (slug, name, description) values
  ('technology', 'Technology', 'Software, engineering, AI, and digital innovation.'),
  ('science', 'Science', 'Research, discovery, mathematics, and the natural world.'),
  ('creative-arts', 'Creative Arts', 'Design, writing, music, film, and visual expression.'),
  ('business', 'Business', 'Entrepreneurship, finance, leadership, and careers.'),
  ('education', 'Education', 'Learning, teaching, academic life, and knowledge sharing.'),
  ('sports', 'Sports', 'Athletics, games, fitness, and sporting communities.')
on conflict (slug) do nothing;

insert into public.interests (field_id, slug, name)
select f.id, i.slug, i.name
from public.fields f
join (values
  ('technology','software-development','Software development'),
  ('technology','artificial-intelligence','Artificial intelligence'),
  ('technology','cybersecurity','Cybersecurity'),
  ('technology','web-development','Web development'),
  ('technology','mobile-development','Mobile development'),
  ('science','physics','Physics'),
  ('science','biology','Biology'),
  ('science','space','Space and astronomy'),
  ('science','environment','Environment'),
  ('science','research','Research'),
  ('creative-arts','graphic-design','Graphic design'),
  ('creative-arts','photography','Photography'),
  ('creative-arts','writing','Writing'),
  ('creative-arts','music','Music'),
  ('creative-arts','film','Film and video'),
  ('business','entrepreneurship','Entrepreneurship'),
  ('business','marketing','Marketing'),
  ('business','finance','Finance'),
  ('business','leadership','Leadership'),
  ('business','freelancing','Freelancing'),
  ('education','teaching','Teaching'),
  ('education','learning','Learning'),
  ('education','mathematics','Mathematics'),
  ('education','languages','Languages'),
  ('education','career-development','Career development'),
  ('sports','football','Football'),
  ('sports','basketball','Basketball'),
  ('sports','athletics','Athletics'),
  ('sports','chess','Chess'),
  ('sports','fitness','Fitness')
) as i(field_slug, slug, name) on f.slug = i.field_slug
on conflict (field_id, slug) do nothing;
