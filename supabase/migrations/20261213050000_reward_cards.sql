-- Stamp cards keyed by the customer's phone (digits with country code). Only admins can read or change them.
-- Customers see their own card through the secret token staff send to their WhatsApp, never by phone number.
create table public.reward_cards (
  phone text primary key check (phone ~ '^[0-9]{8,15}$'),
  token uuid not null unique default gen_random_uuid(),
  stamps integer not null default 0 check (stamps >= 0),
  updated_at timestamptz not null default now()
);
alter table public.reward_cards enable row level security;
create policy "Admins can read reward cards" on public.reward_cards
  for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- Every stamp, removal and redemption, with the staff account that made it.
create table public.reward_events (
  id bigint generated always as identity primary key,
  phone text not null references public.reward_cards on delete cascade,
  change integer not null,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);
alter table public.reward_events enable row level security;
create policy "Admins can read reward events" on public.reward_events
  for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- Staff add (+1), remove (-1) or redeem (-5) stamps. Creates the card on the first stamp.
create function public.reward_add(p_phone text, p_change integer)
returns public.reward_cards
language plpgsql security definer set search_path = '' as $$
declare card public.reward_cards;
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'Only admins can change stamps' using errcode = '42501';
  end if;
  if p_change = 0 or abs(p_change) > 10 then raise exception 'Invalid stamp change'; end if;
  if p_change < 0 and not exists (select 1 from public.reward_cards where phone = p_phone and stamps + p_change >= 0) then
    raise exception 'Not enough stamps';
  end if;
  insert into public.reward_cards (phone, stamps) values (p_phone, p_change)
    on conflict (phone) do update set stamps = public.reward_cards.stamps + p_change, updated_at = now()
    returning * into card;
  insert into public.reward_events (phone, change) values (p_phone, p_change);
  return card;
end $$;
revoke execute on function public.reward_add(text, integer) from public, anon;
grant execute on function public.reward_add(text, integer) to authenticated;

-- The customer's view: stamps for a token, nothing else.
create function public.reward_card(p_token uuid)
returns integer
language sql stable security definer set search_path = '' as $$
  select stamps from public.reward_cards where token = p_token
$$;
revoke execute on function public.reward_card(uuid) from public;
grant execute on function public.reward_card(uuid) to anon, authenticated;

-- Staff can issue a new link if an old one was shared by mistake; the old link stops working.
create function public.reward_new_token(p_phone text)
returns public.reward_cards
language plpgsql security definer set search_path = '' as $$
declare card public.reward_cards;
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'Only admins can change cards' using errcode = '42501';
  end if;
  update public.reward_cards set token = gen_random_uuid(), updated_at = now() where phone = p_phone returning * into card;
  return card;
end $$;
revoke execute on function public.reward_new_token(text) from public, anon;
grant execute on function public.reward_new_token(text) to authenticated;
