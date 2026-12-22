-- Public catalogue details only. Customer enquiries and staff data stay in their existing protected tables.
create table public.commerce_catalogue (
  kind text not null check (kind in ('coffee', 'catering', 'wholesale')),
  id text not null check (id ~ '^[a-z0-9-]+$'),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);
alter table public.commerce_catalogue enable row level security;
grant select on public.commerce_catalogue to anon, authenticated;
grant insert, update, delete on public.commerce_catalogue to authenticated;
create policy "Anyone can read commerce catalogue" on public.commerce_catalogue
  for select to anon, authenticated using (true);
create policy "Admins can edit commerce catalogue" on public.commerce_catalogue
  for all to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));
