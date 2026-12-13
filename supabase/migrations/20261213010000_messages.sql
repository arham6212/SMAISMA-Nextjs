-- Event, wholesale and feedback messages from the customer site, read in the admin inbox.
create table public.messages (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('events', 'wholesale', 'feedback')),
  language text not null default 'en' check (language in ('en', 'ar')),
  fields jsonb not null check (jsonb_typeof(fields) = 'object' and pg_column_size(fields) < 8000),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.messages enable row level security;

-- Visitors can only add new, unhandled messages; they cannot read any back.
create policy "Anyone can send a message" on public.messages
  for insert to anon, authenticated with check (handled = false);
create policy "Admins can read messages" on public.messages
  for select to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy "Admins can update messages" on public.messages
  for update to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));

-- Only the handled flag is editable after sending.
revoke update on public.messages from anon, authenticated;
grant update (handled) on public.messages to authenticated;
revoke insert on public.messages from anon, authenticated;
grant insert (kind, language, fields) on public.messages to anon, authenticated;
