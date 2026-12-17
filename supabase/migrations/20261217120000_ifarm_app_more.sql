-- iFarm app, part 2: farm details, pickup settings, photos, payout account,
-- team members, support messages and (test-mode) payments.
-- Run after 20261217000000_ifarm_app.sql.

-- Farm details and pickup/delivery settings --------------------------------
alter table app_farms
  add column if not exists photo text,
  add column if not exists owner_name text,
  add column if not exists country text,
  add column if not exists region text,
  add column if not exists city text,
  add column if not exists postcode text,
  add column if not exists directions text,
  add column if not exists size numeric,
  add column if not exists size_unit text check (size_unit in ('ha', 'acre', 'm2')),
  add column if not exists about text,
  add column if not exists pickup jsonb;

alter table app_listings add column if not exists photo text;
alter table app_animals add column if not exists photo text;

-- New tables ----------------------------------------------------------------
create table if not exists app_payouts (
  id text primary key,                     -- same as farm_id
  farm_id text not null references app_farms(id) on delete cascade,
  method text not null check (method in ('momo', 'bank', 'paypal')),
  provider text not null default '',
  account text not null,
  holder text not null,
  schedule text not null default 'order' check (schedule in ('order', 'day', 'week')),
  updated_at timestamptz not null default now()
);

create table if not exists app_members (
  id text primary key,
  farm_id text not null references app_farms(id) on delete cascade,
  farm_name text not null,
  phone text not null,                     -- E.164, e.g. +237677123456
  name text not null default '',
  access text not null check (access in ('record', 'sell', 'full')),
  status text not null default 'invited' check (status in ('invited', 'active')),
  created_at timestamptz not null default now(),
  unique (farm_id, phone)
);

create table if not exists app_support (
  id text primary key,
  user_id text not null references app_profiles(id) on delete cascade,
  channel text not null check (channel in ('whatsapp', 'call', 'sms')),
  phone text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists app_payments (
  id text primary key,
  user_id text not null references app_profiles(id) on delete cascade,
  kind text not null check (kind in ('order', 'plan')),
  ref_ids text[] not null,
  amount numeric not null,
  currency text not null,
  method text not null,
  provider text not null default 'test',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  plan_choice jsonb,
  created_at timestamptz not null default now()
);

create index if not exists app_members_phone_idx on app_members (phone);
create index if not exists app_payments_user_idx on app_payments (user_id);

-- Helpers --------------------------------------------------------------------

-- The signed-in user's phone as verified by Supabase Auth, digits only.
-- (app_profiles.phone is typed by the user, so it is never trusted for access.)
create or replace function app_my_phone() returns text
language sql stable security definer set search_path = public, auth as $$
  select regexp_replace(coalesce((select phone from auth.users where id = auth.uid()), ''), '\D', '', 'g');
$$;

-- 'owner', a member's access level ('record', 'sell', 'full') or null.
create or replace function app_farm_access(f text) returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from app_farms where id = f and owner_id = auth.uid()::text) then 'owner'
    else (select access from app_members
          where farm_id = f and app_my_phone() <> '' and regexp_replace(phone, '\D', '', 'g') = app_my_phone()
          limit 1)
  end;
$$;

create or replace function app_can_record(f text) returns boolean
language sql stable as $$ select app_farm_access(f) is not null; $$;

create or replace function app_can_sell(f text) returns boolean
language sql stable as $$ select app_farm_access(f) in ('owner', 'sell', 'full'); $$;

create or replace function app_can_manage(f text) returns boolean
language sql stable as $$ select app_farm_access(f) in ('owner', 'full'); $$;

-- Team members can use farm data at their access level -------------------------
drop policy if exists "own animals" on app_animals;
drop policy if exists "own records" on app_records;
drop policy if exists "own stock" on app_stock;
drop policy if exists "own tasks" on app_tasks;
create policy "farm animals" on app_animals for all to authenticated using (app_can_record(farm_id)) with check (app_can_record(farm_id));
create policy "farm records" on app_records for all to authenticated using (app_can_record(farm_id)) with check (app_can_record(farm_id));
create policy "farm stock" on app_stock for all to authenticated using (app_can_record(farm_id)) with check (app_can_record(farm_id));
create policy "farm tasks" on app_tasks for all to authenticated using (app_can_record(farm_id)) with check (app_can_record(farm_id));

drop policy if exists "read listings" on app_listings;
drop policy if exists "own listings" on app_listings;
create policy "read listings" on app_listings for select to authenticated using (active or app_can_record(farm_id));
create policy "farm listings" on app_listings for all to authenticated using (app_can_sell(farm_id)) with check (app_can_sell(farm_id));

drop policy if exists "read orders" on app_orders;
drop policy if exists "update order" on app_orders;
create policy "read orders" on app_orders for select to authenticated using (buyer_id = auth.uid()::text or app_can_sell(farm_id));
create policy "update order" on app_orders for update to authenticated using (buyer_id = auth.uid()::text or app_can_sell(farm_id));

-- Members with full access may edit the farm's details (not its owner or plan).
create policy "manage farm update" on app_farms for update to authenticated using (app_can_manage(id));

create or replace function app_guard_farm_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'The farm owner cannot be changed here.';
  end if;
  if (new.plan is distinct from old.plan or new.verified is distinct from old.verified)
     and old.owner_id <> auth.uid()::text then
    raise exception 'Only the farm owner can change the plan.';
  end if;
  return new;
end;
$$;
drop trigger if exists app_farms_guard on app_farms;
create trigger app_farms_guard before update on app_farms for each row execute function app_guard_farm_update();

-- Payout account: owner only.
alter table app_payouts enable row level security;
create policy "own payout" on app_payouts for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));

-- Members: the owner manages the team; a member can see their own invite and
-- mark it active (but not change their access, phone or farm).
alter table app_members enable row level security;
create policy "owner manages team" on app_members for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));
create policy "member reads own invite" on app_members for select to authenticated
  using (app_my_phone() <> '' and regexp_replace(phone, '\D', '', 'g') = app_my_phone());
create policy "member accepts own invite" on app_members for update to authenticated
  using (app_my_phone() <> '' and regexp_replace(phone, '\D', '', 'g') = app_my_phone());

create or replace function app_guard_member_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not app_owns_farm(old.farm_id) and (
       new.access is distinct from old.access or new.phone is distinct from old.phone
       or new.farm_id is distinct from old.farm_id or new.farm_name is distinct from old.farm_name) then
    raise exception 'Only the farm owner can change a team member''s access.';
  end if;
  return new;
end;
$$;
drop trigger if exists app_members_guard on app_members;
create trigger app_members_guard before update on app_members for each row execute function app_guard_member_update();

-- Support: you send and read your own messages. The iFarm team reads them with
-- the service role (Supabase dashboard), which skips RLS.
alter table app_support enable row level security;
create policy "send support" on app_support for insert to authenticated with check (user_id = auth.uid()::text);
create policy "read own support" on app_support for select to authenticated using (user_id = auth.uid()::text);

-- Payments (TEST MODE). The app creates a pending payment and the user plays
-- the provider by approving or declining it. When a real provider is added,
-- drop "update own payment" so only the server (an Edge Function using the
-- service role, called by the provider's webhook) can mark payments paid,
-- and stop letting buyers set payment_status on orders.
alter table app_payments enable row level security;
create policy "read own payments" on app_payments for select to authenticated using (user_id = auth.uid()::text);
create policy "start own payment" on app_payments for insert to authenticated with check (user_id = auth.uid()::text and status = 'pending');
create policy "update own payment" on app_payments for update to authenticated using (user_id = auth.uid()::text);

-- Photo storage -----------------------------------------------------------------
-- Public bucket for farm, animal and product photos. Each user writes only in
-- a folder named after their user id: app-photos/<uid>/<folder>/<file>.jpg
insert into storage.buckets (id, name, public)
values ('app-photos', 'app-photos', true)
on conflict (id) do nothing;

create policy "app photos are public" on storage.objects for select
  using (bucket_id = 'app-photos');
create policy "upload own app photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'app-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own app photos" on storage.objects for delete to authenticated
  using (bucket_id = 'app-photos' and (storage.foldername(name))[1] = auth.uid()::text);
