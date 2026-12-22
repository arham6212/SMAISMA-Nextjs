-- Monthly totals for the admin's Reports tab, in Qatar time. Runs as the caller, so RLS shows rows to admins only.
-- A change of -1 corrects a mistaken stamp; anything lower is a redeemed free coffee.
create function public.monthly_report()
returns table (month date, events bigint, wholesale bigint, feedback bigint, stamps bigint, redeemed bigint)
language sql stable set search_path = '' as $$
  select date_trunc('month', at at time zone 'Asia/Qatar')::date as month,
    count(*) filter (where kind = 'events'),
    count(*) filter (where kind = 'wholesale'),
    count(*) filter (where kind = 'feedback'),
    coalesce(sum(change) filter (where change >= -1), 0),
    count(*) filter (where change < -1)
  from (
    select created_at as at, kind, null::integer as change from public.messages
    union all
    select created_at, null, change from public.reward_events
  ) activity
  group by 1 order by 1 desc
$$;
revoke execute on function public.monthly_report() from public, anon;
grant execute on function public.monthly_report() to authenticated;
