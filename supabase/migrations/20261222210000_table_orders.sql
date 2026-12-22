-- Table ordering. Each table has a printed QR code holding its token. Customers order without an account and pay at the counter.
create table public.cafe_tables (
  id bigint generated always as identity primary key,
  name text not null unique check (length(trim(name)) between 1 and 40),
  token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table public.cafe_tables enable row level security;
revoke all on public.cafe_tables from anon, authenticated;
grant select, insert, update, delete on public.cafe_tables to authenticated;
create policy "Admins can manage tables" on public.cafe_tables
  for all to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- Names and prices are copied at order time, so later menu edits or a deleted table never change an old order.
create table public.orders (
  id uuid primary key,
  number bigint generated always as identity unique,
  table_id bigint references public.cafe_tables on delete set null,
  table_name text not null,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  total numeric(10, 2) not null check (total >= 0),
  note text check (length(note) <= 300),
  language text not null default 'en' check (language in ('en', 'ar')),
  status text not null default 'new' check (status in ('new', 'preparing', 'served', 'cancelled')),
  created_at timestamptz not null default now()
);
create index orders_open_idx on public.orders (created_at) where status in ('new', 'preparing');
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select, update (status) on public.orders to authenticated;
create policy "Admins can read orders" on public.orders
  for select to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy "Admins can change order status" on public.orders
  for update to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- What can be ordered right now, with staff edits applied. Used by the two functions below only.
create function public.orderable_products()
returns table (id text, name_en text, name_ar text, price numeric, sizes jsonb)
language sql stable set search_path = '' as $$
  select p.id, coalesce(o.name_en, p.name_en), coalesce(o.name_ar, p.name_ar), coalesce(o.price, p.price),
    (select option->'choices' from jsonb_array_elements(coalesce(p.details->'options', '[]')) option where option->>'name' = 'Size' limit 1)
  from public.menu_products p
  left join public.menu_overrides o on o.product_id = p.id
  where coalesce(o.available, (p.details->>'available')::boolean, true)
    and coalesce(o.listed, (p.details->>'listedOnMenu')::boolean, true)
    and coalesce(o.price, p.price) is not null
$$;
revoke execute on function public.orderable_products() from public, anon, authenticated;

-- The order page: table name plus live prices and stock. Null when the code was replaced or the table deleted.
create function public.table_menu(p_table uuid)
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('table', name,
    'prices', (select coalesce(jsonb_object_agg(id, price), '{}') from public.orderable_products()))
  from public.cafe_tables where token = p_table
$$;
revoke execute on function public.table_menu(uuid) from public;
grant execute on function public.table_menu(uuid) to anon, authenticated;

-- p_items: [{"id": "mocha", "quantity": 2, "options": {"temperature": "iced"}}]. Prices always come from the menu, never the caller.
-- p_order is made on the phone, so retrying after a lost connection cannot order twice.
create function public.place_order(p_table uuid, p_order uuid, p_items jsonb, p_note text, p_language text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  seat public.cafe_tables;
  item jsonb;
  product record;
  quantity integer;
  unit numeric;
  lines jsonb := '[]';
  sum_total numeric := 0;
begin
  -- The lock makes orders from one table queue up, so the limits below hold.
  select * into seat from public.cafe_tables where token = p_table for update;
  if not found then raise exception 'unknown_table'; end if;
  if p_order is null then raise exception 'invalid_order'; end if;
  if exists (select 1 from public.orders where id = p_order) then return; end if;
  if (select count(*) from public.orders where table_id = seat.id and status = 'new') >= 10
    or (select count(*) from public.orders where table_id = seat.id and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too_many_orders';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'invalid_order';
  end if;

  for item in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) <> 'object' or coalesce(item->>'quantity', '') !~ '^[0-9]{1,2}$' then raise exception 'invalid_order'; end if;
    quantity := (item->>'quantity')::integer;
    if quantity not between 1 and 20 then raise exception 'invalid_order'; end if;
    if jsonb_typeof(coalesce(item->'options', '{}')) <> 'object' or length((item->'options')::text) > 200 then raise exception 'invalid_order'; end if;

    select * into product from public.orderable_products() p where p.id = item->>'id';
    if not found then raise exception 'unavailable:%', left(coalesce(item->>'id', ''), 60); end if;
    unit := product.price;
    if product.sizes is not null then
      select (size->>'price')::numeric into unit from jsonb_array_elements(product.sizes) size where size->>'id' = item->'options'->>'size';
      if unit is null then raise exception 'invalid_order'; end if;
    end if;

    sum_total := sum_total + unit * quantity;
    lines := lines || jsonb_build_object('id', product.id, 'name', product.name_en, 'name_ar', product.name_ar,
      'quantity', quantity, 'price', unit, 'options', coalesce(item->'options', '{}'));
  end loop;

  insert into public.orders (id, table_id, table_name, items, total, note, language)
    values (p_order, seat.id, seat.name, lines, sum_total, nullif(left(trim(p_note), 300), ''), case when p_language = 'ar' then 'ar' else 'en' end);
end $$;
revoke execute on function public.place_order(uuid, uuid, jsonb, text, text) from public;
grant execute on function public.place_order(uuid, uuid, jsonb, text, text) to anon, authenticated;

-- The customer's own recent orders, by the random ids kept on their phone.
create function public.my_orders(p_orders uuid[])
returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'number', number, 'table', table_name, 'items', items, 'total', total, 'status', status)
    order by number desc), '[]')
  from public.orders where id = any (p_orders[1:20]) and created_at > now() - interval '6 hours'
$$;
revoke execute on function public.my_orders(uuid[]) from public;
grant execute on function public.my_orders(uuid[]) to anon, authenticated;

-- Reports: add table orders. Cancelled orders are left out.
drop function public.monthly_report();
create function public.monthly_report()
returns table (month date, events bigint, wholesale bigint, feedback bigint, stamps bigint, redeemed bigint, orders bigint, order_total numeric)
language sql stable set search_path = '' as $$
  select date_trunc('month', at at time zone 'Asia/Qatar')::date as month,
    count(*) filter (where kind = 'events'),
    count(*) filter (where kind = 'wholesale'),
    count(*) filter (where kind = 'feedback'),
    coalesce(sum(change) filter (where change >= -1), 0),
    count(*) filter (where change < -1),
    count(total),
    coalesce(sum(total), 0)
  from (
    select created_at as at, kind, null::integer as change, null::numeric as total from public.messages
    union all
    select created_at, null, change, null from public.reward_events
    union all
    select created_at, null, null, total from public.orders where status <> 'cancelled'
  ) activity
  group by 1 order by 1 desc
$$;
revoke execute on function public.monthly_report() from public, anon;
grant execute on function public.monthly_report() to authenticated;
