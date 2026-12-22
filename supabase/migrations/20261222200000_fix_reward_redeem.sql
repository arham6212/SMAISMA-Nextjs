-- Redeeming and removing stamps always failed: Postgres checks stamps >= 0 on the proposed insert row (-5)
-- before it sees the existing card. Only positive changes may insert; the rest update the card directly.
create or replace function public.reward_add(p_phone text, p_change integer)
returns public.reward_cards
language plpgsql security definer set search_path = '' as $$
declare card public.reward_cards;
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'Only admins can change stamps' using errcode = '42501';
  end if;
  if p_change is null or p_change = 0 or abs(p_change) > 10 then raise exception 'Invalid stamp change'; end if;
  if p_change > 0 then
    insert into public.reward_cards (phone, stamps) values (p_phone, p_change)
      on conflict (phone) do update set stamps = public.reward_cards.stamps + p_change, updated_at = now()
      returning * into card;
  else
    update public.reward_cards set stamps = stamps + p_change, updated_at = now()
      where phone = p_phone and stamps + p_change >= 0
      returning * into card;
    if not found then raise exception 'Not enough stamps'; end if;
  end if;
  insert into public.reward_events (phone, change) values (p_phone, p_change);
  return card;
end $$;
