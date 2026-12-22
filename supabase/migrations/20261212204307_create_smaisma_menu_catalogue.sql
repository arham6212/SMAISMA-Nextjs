create table public.menu_catalogue (
  id text primary key,
  metadata jsonb not null check (jsonb_typeof(metadata) = 'object')
);

create table public.menu_categories (
  id text primary key,
  name text not null,
  sort_order integer not null check (sort_order >= 0)
);

create table public.menu_products (
  id text primary key,
  category_id text not null references public.menu_categories(id),
  sort_order integer not null check (sort_order >= 0),
  name text not null,
  arabic_name text not null,
  kind text not null check (kind in ('drink', 'dessert')),
  price numeric check (price >= 0),
  currency text not null check (currency = 'QAR'),
  listed_on_menu boolean not null,
  details jsonb not null check (jsonb_typeof(details) = 'object')
);

create index menu_products_category_order_idx on public.menu_products (category_id, sort_order);

alter table public.menu_catalogue enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_products enable row level security;

revoke all on table public.menu_catalogue, public.menu_categories, public.menu_products from public, anon, authenticated;
