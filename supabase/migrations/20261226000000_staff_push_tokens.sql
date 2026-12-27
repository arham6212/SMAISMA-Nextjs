-- Staff FCM device tokens for push notifications.
create table if not exists public.staff_push_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);

alter table public.staff_push_tokens enable row level security;

create policy "Admins can manage their own push tokens"
  on public.staff_push_tokens
  for all
  to authenticated
  using (
    user_id = auth.uid()
    and exists (select 1 from public.admins where admins.user_id = auth.uid())
  )
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.admins where admins.user_id = auth.uid())
  );

create or replace function public.register_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'Not authorized';
  end if;

  if p_token is null or length(trim(p_token)) = 0 then
    raise exception 'Token is required';
  end if;

  insert into public.staff_push_tokens (token, user_id, updated_at)
  values (trim(p_token), auth.uid(), now())
  on conflict (token) do update
    set user_id = excluded.user_id,
        updated_at = now();
end;
$$;
