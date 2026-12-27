-- Why an order was cancelled. Optional, so staff apps that don't send a reason yet can still cancel.
alter table public.orders add column cancel_reason text
  check (cancel_reason in ('sold_out', 'customer', 'duplicate', 'closed', 'not_collected', 'fake', 'other'));
grant update (cancel_reason) on public.orders to authenticated;

-- A reopened order loses its reason, whichever app reopens it.
create function public.clear_cancel_reason()
returns trigger
language plpgsql set search_path = '' as $$
begin
  new.cancel_reason := null;
  return new;
end $$;
revoke execute on function public.clear_cancel_reason() from public, anon, authenticated;
create trigger clear_cancel_reason before update on public.orders
  for each row when (new.status <> 'cancelled' and new.cancel_reason is not null) execute function public.clear_cancel_reason();

-- Customers see the reasons that help them. The others stay with staff.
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
    'status', status,
    'cancel_reason', case when cancel_reason in ('sold_out', 'customer', 'duplicate', 'closed') then cancel_reason end
  ) order by number desc), '[]')
  from public.orders where id = any (p_orders[1:20]) and created_at > now() - interval '6 hours'
$$;
