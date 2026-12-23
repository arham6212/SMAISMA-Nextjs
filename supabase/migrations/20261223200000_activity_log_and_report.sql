-- Who changed what in the admin or the staff app. Triggers write it, so no screen can forget to. Admins can read it; nobody can edit it.
create table public.activity_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  staff_email text, -- null: changed outside the admin, e.g. in the Supabase dashboard
  area text not null,
  action text not null check (action in ('insert', 'update', 'delete', 'publish')),
  subject text not null,
  changes jsonb not null default '{}'
);
create index activity_log_created_at_idx on public.activity_log (created_at);
alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon, authenticated;
grant select on public.activity_log to authenticated;
create policy "Admins can read the activity log" on public.activity_log
  for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));

create function public.log_activity()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  old_row jsonb := case when tg_op = 'INSERT' then '{}' else jsonb_strip_nulls(to_jsonb(old)) end;
  new_row jsonb := case when tg_op = 'DELETE' then '{}' else jsonb_strip_nulls(to_jsonb(new)) end;
  row_data jsonb := old_row || new_row;
  changed jsonb;
begin
  -- Long content (objects, lists) and QR code tokens are logged by name only, never by value.
  select coalesce(jsonb_object_agg(key, case
      when key = 'token' or jsonb_typeof(value) in ('object', 'array') then '{}'
      else jsonb_strip_nulls(jsonb_build_object('from', left(old_row->>key, 200), 'to', left(new_row->>key, 200))) end), '{}')
    into changed
    from jsonb_each(row_data)
    where old_row->key is distinct from new_row->key
      and key not in ('id', 'kind', 'phone', 'product_id', 'created_at', 'created_by', 'updated_at', 'updated_by');
  if tg_op = 'UPDATE' and changed = '{}' then return null; end if;

  insert into public.activity_log (staff_email, area, action, subject, changes) values (
    (select email from auth.users where id = auth.uid()), tg_table_name, lower(tg_op),
    case tg_table_name
      when 'orders' then 'Order ' || (row_data->>'number') || ' · ' || (row_data->>'table_name')
      when 'messages' then (row_data->>'kind') || ' ' || (row_data->>'id')
      when 'menu_overrides' then coalesce((select name_en from public.menu_products where id = row_data->>'product_id'), row_data->>'product_id')
      when 'menu_products' then row_data->>'name_en'
      when 'cafe_tables' then row_data->>'name'
      when 'commerce_catalogue' then (row_data->>'kind') || ' · ' || (row_data->>'id')
      when 'site_settings' then 'Hours & banner'
      else 'Card ending ' || right(row_data->>'phone', 4) -- the log outlives a deleted card, so no full number
    end, changed);
  return null;
end $$;
revoke execute on function public.log_activity() from public, anon, authenticated;

create trigger log_activity after update on public.orders for each row execute function public.log_activity();
create trigger log_activity after update on public.messages for each row execute function public.log_activity();
create trigger log_activity after insert or update or delete on public.menu_overrides for each row execute function public.log_activity();
create trigger log_activity after insert or update or delete on public.menu_products for each row execute function public.log_activity();
create trigger log_activity after insert or update or delete on public.cafe_tables for each row execute function public.log_activity();
create trigger log_activity after insert or update or delete on public.commerce_catalogue for each row execute function public.log_activity();
create trigger log_activity after update on public.site_settings for each row execute function public.log_activity();
create trigger log_activity after insert on public.reward_events for each row execute function public.log_activity();
create trigger log_activity after update of token on public.reward_cards for each row execute function public.log_activity();

-- Called by /api/publish once the rebuild has started.
create function public.log_publish()
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'Only admins can publish' using errcode = '42501';
  end if;
  insert into public.activity_log (staff_email, area, action, subject)
    values ((select email from auth.users where id = auth.uid()), 'website', 'publish', 'Customer site');
end $$;
revoke execute on function public.log_publish() from public, anon;
grant execute on function public.log_publish() to authenticated;

-- Everything the Reports tab shows for a range of Qatar days, both included. Runs as the caller, so RLS limits it to admins.
create function public.activity_report(p_from date, p_to date)
returns jsonb
language sql stable set search_path = '' as $$
  with bounds as (
    select p_from::timestamp at time zone 'Asia/Qatar' as start_at, (p_to + 1)::timestamp at time zone 'Asia/Qatar' as end_at
  ), o as (
    select orders.*, created_at at time zone 'Asia/Qatar' as local_at from public.orders, bounds where created_at >= start_at and created_at < end_at
  ), m as (
    select messages.*, created_at at time zone 'Asia/Qatar' as local_at from public.messages, bounds where created_at >= start_at and created_at < end_at
  ), r as (
    select change from public.reward_events, bounds where created_at >= start_at and created_at < end_at
  )
  select jsonb_build_object(
    'orders', (select jsonb_build_object('placed', count(*), 'served', count(*) filter (where status = 'served'),
      'cancelled', count(*) filter (where status = 'cancelled'), 'open', count(*) filter (where status in ('new', 'preparing')),
      'total', coalesce(sum(total) filter (where status <> 'cancelled'), 0),
      'average', coalesce(round(avg(total) filter (where status <> 'cancelled'), 2), 0)) from o),
    'inquiries', (select jsonb_object_agg(kind, jsonb_build_object('received', received, 'handled', handled)) from (
      select k.kind, count(m.id) as received, count(m.id) filter (where m.handled) as handled
      from unnest(array['events', 'wholesale', 'feedback']) k(kind) left join m on m.kind = k.kind group by k.kind) kinds),
    'stamps', (select coalesce(sum(change) filter (where change >= -1), 0) from r),
    'redeemed', (select count(*) from r where change < -1),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'orders', orders, 'total', total, 'inquiries', inquiries) order by day desc), '[]') from (
      select day, count(total) as orders, coalesce(sum(total), 0) as total, count(*) filter (where total is null) as inquiries from (
        select local_at::date as day, total from o where status <> 'cancelled'
        union all select local_at::date, null from m) activity group by day) days),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'quantity', quantity, 'total', total) order by quantity desc, name), '[]') from (
      select max(line->>'name') as name, sum((line->>'quantity')::integer) as quantity, sum((line->>'quantity')::integer * (line->>'price')::numeric) as total
      from o, jsonb_array_elements(o.items) line where status <> 'cancelled' group by line->>'id' order by 2 desc, 1 limit 10) top),
    'hours', (select coalesce(jsonb_agg(jsonb_build_object('hour', hour, 'orders', orders) order by hour), '[]') from (
      select extract(hour from local_at)::integer as hour, count(*) as orders from o where status <> 'cancelled' group by 1) busy)
  )
$$;
revoke execute on function public.activity_report(date, date) from public, anon;
grant execute on function public.activity_report(date, date) to authenticated;
