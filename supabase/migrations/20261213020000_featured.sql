-- Homepage carousel position: 1 is first, 0 removes a drink that is featured by default, null keeps the default.
alter table public.menu_overrides add column featured smallint check (featured >= 0);
