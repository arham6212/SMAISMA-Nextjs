-- Orders sent without a table QR code are limited per internet connection, so one person can't fill the queue for everyone.
-- Phones on the café's Wi-Fi or one mobile network can share a connection, so the limits leave room for several customers.
-- Only website orders from the last 2 hours count: staff-logged and forgotten orders no longer block customers.

-- Which connection sent each recent website order. Nobody can read it through the API, and rows go when the next order arrives after 2 hours.
create table public.order_sources (
  order_id uuid primary key references public.orders on delete cascade,
  client cidr,
  created_at timestamptz not null default now()
);
alter table public.order_sources enable row level security;
revoke all on public.order_sources from anon, authenticated;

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
  headers json := nullif(current_setting('request.headers', true), '')::json;
  sender cidr;
  waiting integer;
  recent integer;
  client_waiting integer;
  client_recent integer;
begin
  if p_order is null then raise exception 'invalid_order'; end if;
  -- One website order at a time, so orders sent together can't slip past the limits.
  perform pg_advisory_xact_lock(hashtext('place_website_order'));
  if exists (select 1 from public.orders where id = p_order) then return; end if;

  begin
    sender := coalesce(headers->>'cf-connecting-ip', split_part(headers->>'x-forwarded-for', ',', 1))::inet;
    -- One IPv6 connection owns a whole /64, so it counts as one.
    sender := network(set_masklen(sender::inet, case family(sender) when 6 then 64 else 32 end));
  exception when others then
    sender := null; -- Only the limits for everyone apply.
  end;

  delete from public.order_sources where created_at < now() - interval '2 hours';
  select count(*) filter (where o.status = 'new'), count(*) filter (where s.created_at > now() - interval '1 hour'),
    count(*) filter (where o.status = 'new' and s.client = sender),
    count(*) filter (where s.created_at > now() - interval '1 hour' and s.client = sender)
  into waiting, recent, client_waiting, client_recent
  from public.order_sources s join public.orders o on o.id = s.order_id;
  if waiting >= 30 or recent >= 60 or client_waiting >= 5 or client_recent >= 15 then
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
  insert into public.order_sources (order_id, client) values (p_order, sender);
end $$;
