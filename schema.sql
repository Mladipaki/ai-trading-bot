-- Pokrenuti u NOVOM Supabase projektu. Ne menja tabele aplikacije Moje smene.
create table if not exists public.trading_paper_v1 (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  candles jsonb not null check (jsonb_typeof(candles) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.trading_paper_v1 enable row level security;
revoke all on public.trading_paper_v1 from anon, authenticated;
grant select, insert, update on public.trading_paper_v1 to authenticated;
drop policy if exists paper_read on public.trading_paper_v1;
create policy paper_read on public.trading_paper_v1 for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists paper_insert on public.trading_paper_v1;
create policy paper_insert on public.trading_paper_v1 for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists paper_update on public.trading_paper_v1;
create policy paper_update on public.trading_paper_v1 for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
