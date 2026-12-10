-- Keep member profiles private until explicit, age-aware discovery controls are implemented.
drop policy if exists "Authenticated users can view profiles" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
