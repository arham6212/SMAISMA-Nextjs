-- Unify QR table ordering with /menu and /order: capture customer_name, fulfilment, and edited table labels.
alter table public.orders
  add column if not exists customer_name text check (length(customer_name) <= 40),
  add column if not exists fulfilment text not null default 'dine-in' check (fulfilment in ('dine-in', 'pickup')),
  add column if not exists scanned_table_name text check (length(scanned_table_name) <= 40);

update public.orders
set fulfilment = 'pickup'
where table_id is null
  and (table_name = 'Website · Pickup' or table_name like 'Pickup · %');

-- Replace 5-arg place_order with 7-arg signature accepting optional customer name and edited table label.
-- Keeps table_id tied to the scanned QR token so per-table rate limits and auditability still apply.
drop function if exists public.place_order(uuid, uuid, jsonb, text, text);
create or replace function public.place_order(
  p_table uuid,
  p_order uuid,
  p_items jsonb,
  p_note text,
  p_language text,
  p_customer_name text default null,
  p_table_override text default null
)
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
  clean_name text := nullif(left(trim(coalesce(p_customer_name, '')), 40), '');
  clean_override text := nullif(left(trim(coalesce(p_table_override, '')), 40), '');
  effective_table text;
  original_table text;
begin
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
    lines := lines || jsonb_build_object(
      'id', product.id,
      'name', product.name_en,
      'name_ar', product.name_ar,
      'quantity', quantity,
      'price', unit,
      'options', coalesce(item->'options', '{}')
    );
  end loop;

  if clean_override is not null and clean_override <> seat.name then
    effective_table := clean_override;
    original_table := seat.name;
  else
    effective_table := seat.name;
    original_table := null;
  end if;

  insert into public.orders (id, table_id, table_name, scanned_table_name, customer_name, fulfilment, items, total, note, language)
    values (
      p_order,
      seat.id,
      effective_table,
      original_table,
      clean_name,
      'dine-in',
      lines,
      sum_total,
      nullif(left(trim(p_note), 300), ''),
      case when p_language = 'ar' then 'ar' else 'en' end
    );
end $$;
revoke execute on function public.place_order(uuid, uuid, jsonb, text, text, text, text) from public;
grant execute on function public.place_order(uuid, uuid, jsonb, text, text, text, text) to anon, authenticated;

-- Fix place_website_order silently dropping customer_name when a dine-in table label is provided.
create or replace function public.place_website_order(
  p_order uuid,
  p_items jsonb,
  p_note text,
  p_language text,
  p_fulfilment text default 'pickup',
  p_customer_name text default null,
  p_table_label text default null
)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  item jsonb;
  product record;
  quantity integer;
  unit numeric;
  lines jsonb := '[]';
  sum_total numeric := 0;
  clean_fulfilment text := case when p_fulfilment = 'dine-in' then 'dine-in' else 'pickup' end;
  clean_name text := nullif(left(trim(coalesce(p_customer_name, '')), 40), '');
  clean_table text := nullif(left(trim(coalesce(p_table_label, '')), 40), '');
  label text;
begin
  if p_order is null then raise exception 'invalid_order'; end if;
  if exists (select 1 from public.orders where id = p_order) then return; end if;

  if (select count(*) from public.orders where table_id is null and status = 'new') >= 30
    or (select count(*) from public.orders where table_id is null and created_at > now() - interval '1 hour') >= 60 then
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
    lines := lines || jsonb_build_object(
      'id', product.id,
      'name', product.name_en,
      'name_ar', product.name_ar,
      'quantity', quantity,
      'price', unit,
      'options', coalesce(item->'options', '{}')
    );
  end loop;

  if clean_fulfilment = 'dine-in' then
    label := coalesce(clean_table, 'Dine-in');
  else
    label := 'Counter pickup';
  end if;

  insert into public.orders (id, table_id, table_name, scanned_table_name, customer_name, fulfilment, items, total, note, language)
    values (
      p_order,
      null,
      label,
      null,
      clean_name,
      clean_fulfilment,
      lines,
      sum_total,
      nullif(left(trim(p_note), 300), ''),
      case when p_language = 'ar' then 'ar' else 'en' end
    );
end $$;
revoke execute on function public.place_website_order(uuid, jsonb, text, text, text, text, text) from public;
grant execute on function public.place_website_order(uuid, jsonb, text, text, text, text, text) to anon, authenticated;

-- Include customer_name, fulfilment, and scanned_table_name in customer status polling.
create or replace function public.my_orders(p_orders uuid[])
returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id,
    'number', number,
    'table', table_name,
    'customer_name', customer_name,
    'fulfilment', fulfilment,
    'scanned_table_name', scanned_table_name,
    'items', items,
    'total', total,
    'status', status
  ) order by number desc), '[]')
  from public.orders where id = any (p_orders[1:20]) and created_at > now() - interval '6 hours'
$$;
revoke execute on function public.my_orders(uuid[]) from public;
grant execute on function public.my_orders(uuid[]) to anon, authenticated;
