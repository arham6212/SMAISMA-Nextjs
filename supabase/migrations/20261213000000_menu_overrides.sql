-- Admins: add a row per staff account after creating the user in Supabase Auth.
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.admins enable row level security;
create policy "Admins can see their own row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- Menu edits layered over smaisma-menu.json. Null means "use the printed value".
create table public.menu_overrides (
  product_id text primary key,
  price numeric(8, 2) check (price >= 0),
  available boolean,
  listed boolean,
  name_en text,
  name_ar text,
  description_en text,
  description_ar text,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users on delete set null
);
alter table public.menu_overrides enable row level security;
create policy "Anyone can read the menu" on public.menu_overrides
  for select to anon, authenticated using (true);
create policy "Admins can change the menu" on public.menu_overrides
  for all to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));
