-- BazarDam Phase C (22 Dec 2026): account sync + admin.
-- Applied to the shared Supabase project (same project as bazardam_reports;
-- auth users are shared with TechUnlock, BazarDam tables are separate).
-- mailer_autoconfirm=true on the project, so email signup is auto-confirmed.
-- Auth redirect allow-list must include https://bazardam.zerostudio.tech/**
-- (added 22 Dec 2026; site_url left untouched — it belongs to TechUnlock).

-- Admins: a row here = BazarDam admin. Only the service role / Muse via the
-- management API may insert (no public policy), so nobody can self-promote.
create table if not exists public.bazardam_admins(
 user_id uuid primary key references auth.users(id) on delete cascade,
 email text,
 created_at timestamptz not null default now()
);
alter table public.bazardam_admins enable row level security;
-- a signed-in user may only check their own row (am I admin?)
drop policy if exists bd_admins_read_own on public.bazardam_admins;
create policy bd_admins_read_own on public.bazardam_admins for select
 to authenticated using (auth.uid()=user_id);
grant select on public.bazardam_admins to authenticated;

-- security definer so report/state policies can test admin without RLS
-- recursion on bazardam_admins.
create or replace function public.is_bazardam_admin()
returns boolean language sql stable security definer
set search_path=public as $$
 select exists(select 1 from public.bazardam_admins where user_id=auth.uid())
$$;
revoke all on function public.is_bazardam_admin() from public;
grant execute on function public.is_bazardam_admin() to anon, authenticated;

-- Per-user synced state: watchlist, bazar list, points, report count,
-- notification opt-in. Merge rule on login (client, js/account.js):
-- watchlist = union; bazar list = union of items, qty = max(local, remote)
-- per item (never summed, so re-login cannot double quantities);
-- points / my_reports = max(local, remote) (never summed, same reason).
create table if not exists public.bazardam_user_state(
 user_id uuid primary key references auth.users(id) on delete cascade,
 watchlist jsonb not null default '[]'::jsonb
   check (jsonb_typeof(watchlist)='array'),
 bazar_list jsonb not null default '[]'::jsonb
   check (jsonb_typeof(bazar_list)='array'),
 points int not null default 0 check (points>=0 and points<1000000),
 my_reports int not null default 0 check (my_reports>=0),
 notify_opt_in boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.bazardam_user_state enable row level security;
drop policy if exists bd_state_read_own on public.bazardam_user_state;
create policy bd_state_read_own on public.bazardam_user_state for select
 to authenticated using (auth.uid()=user_id or public.is_bazardam_admin());
drop policy if exists bd_state_insert_own on public.bazardam_user_state;
create policy bd_state_insert_own on public.bazardam_user_state for insert
 to authenticated with check (auth.uid()=user_id);
drop policy if exists bd_state_update_own on public.bazardam_user_state;
create policy bd_state_update_own on public.bazardam_user_state for update
 to authenticated
 using (auth.uid()=user_id or public.is_bazardam_admin())
 with check (auth.uid()=user_id or public.is_bazardam_admin());
grant select, insert, update on public.bazardam_user_state to authenticated;

-- Reports: link to account when signed in; admins moderate.
alter table public.bazardam_reports
 add column if not exists user_id uuid references auth.users(id)
 on delete set null;
create index if not exists bd_reports_user_idx
 on public.bazardam_reports(user_id, created_at desc);
-- public insert still cannot self-approve, and cannot claim another user
drop policy if exists bd_reports_insert on public.bazardam_reports;
create policy bd_reports_insert on public.bazardam_reports for insert
 with check (status='pending'
   and (user_id is null or user_id=auth.uid()));
-- admins see every report incl. rejected (public read policy unchanged:
-- pending+approved only, so rejected stays hidden from the public)
drop policy if exists bd_reports_admin_read on public.bazardam_reports;
create policy bd_reports_admin_read on public.bazardam_reports for select
 to authenticated using (public.is_bazardam_admin());
-- only admins may approve/reject, adjust points or payout_status
drop policy if exists bd_reports_admin_update on public.bazardam_reports;
create policy bd_reports_admin_update on public.bazardam_reports for update
 to authenticated
 using (public.is_bazardam_admin())
 with check (public.is_bazardam_admin());
grant select, insert on public.bazardam_reports to anon;
grant select, insert, update on public.bazardam_reports to authenticated;
