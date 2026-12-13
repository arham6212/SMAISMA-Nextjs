-- One row of site-wide text staff can change. Null hours means the default; an empty banner hides it.
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  hours_en text,
  hours_ar text,
  banner_en text,
  banner_ar text,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1);
alter table public.site_settings enable row level security;
create policy "Anyone can read site settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Admins can change site settings" on public.site_settings
  for update to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));
