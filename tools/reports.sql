create extension if not exists pgcrypto;
create table if not exists public.bazardam_reports(
 id uuid primary key default gen_random_uuid(),
 item_slug text not null check (char_length(item_slug) between 1 and 80),
 item_name text not null check (char_length(item_name) between 1 and 120),
 area text not null check (char_length(area) between 2 and 80),
 area_key text check (area_key is null or char_length(area_key)<=40),
 area_detail text check (area_detail is null or char_length(area_detail)<=80),
 division text check (division is null or char_length(division)<=40),
 price numeric not null check (price>0 and price<100000),
 unit text not null default 'kg' check (char_length(unit)<=20),
 reporter_name text check (reporter_name is null or char_length(reporter_name)<=60),
 device_id text check (device_id is null or char_length(device_id)<=64),
 points int not null default 5,
 payout_status text not null default 'unpaid' check (payout_status in ('unpaid','paid','void')),
 -- verification: new user reports are always 'pending'; only an admin
 -- (service role / Supabase table editor) may set 'approved' (= verified
 -- badge on the site) or 'rejected' (hidden from public read).
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
-- migration for tables created before status/area_key existed (applied 2026-12-22):
alter table public.bazardam_reports add column if not exists status text not null default 'pending';
alter table public.bazardam_reports add column if not exists area_key text;
alter table public.bazardam_reports add column if not exists area_detail text;
create index if not exists bd_reports_item_idx on public.bazardam_reports(item_slug, created_at desc);
create index if not exists bd_reports_created_idx on public.bazardam_reports(created_at desc);
create index if not exists bd_reports_area_idx on public.bazardam_reports(area_key, created_at desc);
alter table public.bazardam_reports enable row level security;
-- public read: pending + approved only (rejected stays hidden); the site
-- labels pending as unverified and approved as admin-verified.
drop policy if exists bd_reports_read on public.bazardam_reports;
create policy bd_reports_read on public.bazardam_reports for select
 using (status in ('pending','approved'));
-- public insert can never self-approve:
drop policy if exists bd_reports_insert on public.bazardam_reports;
create policy bd_reports_insert on public.bazardam_reports for insert
 with check (status='pending');
