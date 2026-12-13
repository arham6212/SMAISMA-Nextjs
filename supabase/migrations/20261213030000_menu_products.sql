-- Products added in the admin, on top of the printed menu. Later edits go through menu_overrides like any product.
create table public.menu_products (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null,
  kind text not null check (kind in ('drink', 'dessert')),
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  price numeric(8, 2) check (price >= 0),
  photo_url text,
  created_at timestamptz not null default now()
);
alter table public.menu_products enable row level security;
create policy "Anyone can read added products" on public.menu_products
  for select to anon, authenticated using (true);
create policy "Admins can change added products" on public.menu_products
  for all to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- Replacement photo for any product, printed or added.
alter table public.menu_overrides add column photo_url text;

-- Public photo bucket: anyone can view, only admins can upload or replace.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-photos', 'menu-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);
create policy "Admins can upload menu photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'menu-photos' and exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy "Admins can replace menu photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-photos' and exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy "Admins can delete menu photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'menu-photos' and exists (select 1 from public.admins where user_id = (select auth.uid())));
