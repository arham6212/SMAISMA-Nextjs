-- Staff log orders taken at the counter. Names, prices and stock come from the menu, as for customer orders, and staff still can't write to public.orders directly.

-- What staff can log right now, with the choices each item needs. Same rules as choiceGroups in lib/orders.ts.
create function public.staff_menu()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'Only admins can log orders' using errcode = '42501';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'name', o.name_en,
    'price', o.price,
    'temperatures', (select coalesce(jsonb_agg(distinct t.value), '[]') from (
        select value from jsonb_array_elements_text(coalesce(p.details->'customerConfirmed'->'temperatures',
          (select jsonb_agg(variant->'temperature') from jsonb_array_elements(p.details->'variants') variant), '[]'))
      ) t where t.value in ('hot', 'iced')),
    'flavors', (select coalesce(jsonb_agg(flavor->>'id'), '[]') from jsonb_array_elements(coalesce(p.details->'customerConfirmed'->'flavors', '[]')) flavor),
    'toppings', coalesce((select option->'choices' from jsonb_array_elements(coalesce(p.details->'options', '[]')) option where option->>'name' = 'Topping' limit 1), '[]'),
    'sizes', coalesce(o.sizes, '[]')
  ) order by p.sort_order nulls last, o.name_en), '[]')
  from public.orderable_products() o join public.menu_products p on p.id = o.id);
end $$;
revoke execute on function public.staff_menu() from public, anon;
grant execute on function public.staff_menu() to authenticated;

-- Without a table the order is a counter order. Sending the same order id again returns the saved order, so a retry can't log it twice.
create function public.log_order(
  p_order uuid,
  p_items jsonb,
  p_table text default null,
  p_customer_name text default null,
  p_note text default null,
  p_status text default 'new'
)
returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  saved public.orders;
  item jsonb;
  product record;
  quantity integer;
  unit numeric;
  lines jsonb := '[]';
  sum_total numeric := 0;
  clean_table text := nullif(left(trim(p_table), 40), '');
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'Only admins can log orders' using errcode = '42501';
  end if;
  select * into saved from public.orders where id = p_order;
  if found then return saved; end if;
  if p_order is null or p_status is null or p_status not in ('new', 'preparing', 'served')
    or p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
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

  insert into public.orders (id, table_name, customer_name, fulfilment, items, total, note, status)
    values (p_order, coalesce(clean_table, 'Walk-in'), nullif(left(trim(p_customer_name), 40), ''),
      case when clean_table is null then 'pickup' else 'dine-in' end, lines, sum_total, nullif(left(trim(p_note), 300), ''), p_status)
    returning * into saved;
  insert into public.activity_log (staff_email, area, action, subject)
    values ((select email from auth.users where id = auth.uid()), 'orders', 'insert', 'Order ' || saved.number || ' · ' || saved.table_name);
  return saved;
end $$;
revoke execute on function public.log_order(uuid, jsonb, text, text, text, text) from public, anon;
grant execute on function public.log_order(uuid, jsonb, text, text, text, text) to authenticated;
