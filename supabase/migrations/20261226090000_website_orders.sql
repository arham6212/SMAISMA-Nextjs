-- Direct website orders (pickup or dine-in without a table QR token).
-- Reuses public.orders (table_id is null) so staff manage them in the same /admin Orders desk.

create function public.website_menu()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'prices', (select coalesce(jsonb_object_agg(id, price), '{}') from public.orderable_products())
  )
$$;
revoke execute on function public.website_menu() from public;
grant execute on function public.website_menu() to anon, authenticated;

create function public.place_website_order(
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
  label text;
  clean_name text := nullif(left(trim(coalesce(p_customer_name, '')), 30), '');
  clean_table text := nullif(left(trim(coalesce(p_table_label, '')), 30), '');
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

  if p_fulfilment = 'dine-in' then
    label := coalesce(
      case when clean_table is not null then 'Website · ' || clean_table end,
      case when clean_name is not null then 'Dine-in · ' || clean_name end,
      'Website · Dine-in'
    );
  else
    label := coalesce(
      case when clean_name is not null then 'Pickup · ' || clean_name end,
      'Website · Pickup'
    );
  end if;

  insert into public.orders (id, table_id, table_name, items, total, note, language)
    values (
      p_order,
      null,
      label,
      lines,
      sum_total,
      nullif(left(trim(p_note), 300), ''),
      case when p_language = 'ar' then 'ar' else 'en' end
    );
end $$;
revoke execute on function public.place_website_order(uuid, jsonb, text, text, text, text, text) from public;
grant execute on function public.place_website_order(uuid, jsonb, text, text, text, text, text) to anon, authenticated;
