-- iFarm app (the redesigned mobile app under /app).
-- Separate app_* tables so the existing website tables are left alone.
-- Column names are the snake_case form of the fields in src/app/types.ts.

create table if not exists app_profiles (
  id text primary key,                     -- auth.users.id
  phone text not null,
  name text not null,
  role text not null check (role in ('farmer', 'buyer')),
  location text not null default '',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists app_farms (
  id text primary key,
  owner_id text not null references app_profiles(id) on delete cascade,
  name text not null,
  location text not null default '',
  plan text not null default 'starter' check (plan in ('starter', 'pro', 'business')),
  rating_avg numeric not null default 0,
  rating_count integer not null default 0,
  verified boolean not null default false,
  pickup_note text not null default ''
);

create table if not exists app_animals (
  id text primary key,
  farm_id text not null references app_farms(id) on delete cascade,
  kind text not null,
  is_batch boolean not null default false,
  tag text not null default '',
  name text not null default '',
  breed text not null default '',
  sex text not null default 'mixed',
  count integer not null default 1,
  birth_date date,
  weight_kg numeric,
  pen text,
  notes text,
  health text not null default 'healthy' check (health in ('healthy', 'watch', 'vet')),
  status text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists app_records (
  id text primary key,
  farm_id text not null references app_farms(id) on delete cascade,
  animal_id text references app_animals(id) on delete set null,
  type text not null check (type in ('feeding', 'health', 'breeding', 'harvest', 'weight', 'purchase')),
  date timestamptz not null,
  title text not null default '',
  detail text not null default '',
  cost numeric not null default 0,
  weight_kg numeric
);

create table if not exists app_stock (
  id text primary key,
  farm_id text not null references app_farms(id) on delete cascade,
  category text not null check (category in ('supply', 'produce')),
  name text not null,
  unit text not null,
  quantity numeric not null default 0,
  daily_use numeric,
  capacity numeric not null default 0,
  note text
);

create table if not exists app_listings (
  id text primary key,
  farm_id text not null references app_farms(id) on delete cascade,
  farm_name text not null,
  stock_item_id text references app_stock(id) on delete set null,
  name text not null,
  category text not null,
  unit text not null,
  price numeric not null,
  currency text not null,
  quantity numeric not null default 0,
  pickup boolean not null default true,
  delivery boolean not null default false,
  delivery_fee numeric not null default 0,
  description text not null default '',
  active boolean not null default true,
  distance_km numeric,
  created_at timestamptz not null default now()
);

create table if not exists app_orders (
  id text primary key,
  code text not null,
  buyer_id text not null references app_profiles(id),
  buyer_name text not null,
  farm_id text not null references app_farms(id),
  farm_name text not null,
  lines jsonb not null,
  currency text not null,
  subtotal numeric not null,
  delivery_fee numeric not null default 0,
  service_fee numeric not null default 0,
  total numeric not null,
  fulfilment text not null check (fulfilment in ('pickup', 'delivery')),
  pay_method text not null,
  payment_status text not null default 'pending' check (payment_status in ('paid', 'pay_on_collection', 'pending')),
  status text not null default 'placed' check (status in ('placed', 'confirmed', 'ready', 'received', 'declined')),
  created_at timestamptz not null default now(),
  rating integer check (rating between 1 and 5),
  review text,
  tags text[]
);

create table if not exists app_subscriptions (
  id text primary key,                     -- same as farm_id
  farm_id text not null references app_farms(id) on delete cascade,
  plan text not null,
  cycle text not null check (cycle in ('month', 'year')),
  currency text not null,
  amount numeric not null,
  status text not null default 'active' check (status in ('active', 'cancelling')),
  auto_renew boolean not null default true,
  renews_at timestamptz not null,
  pay_method text not null,
  history jsonb not null default '[]'::jsonb
);

create table if not exists app_notices (
  id text primary key,
  user_id text not null references app_profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  meta text not null default '',
  link text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists app_tasks (
  id text primary key,
  farm_id text not null references app_farms(id) on delete cascade,
  title text not null,
  meta text not null default '',
  due timestamptz not null,
  done boolean not null default false
);

create index if not exists app_listings_active_idx on app_listings (active, farm_id);
create index if not exists app_orders_buyer_idx on app_orders (buyer_id);
create index if not exists app_orders_farm_idx on app_orders (farm_id);
create index if not exists app_notices_user_idx on app_notices (user_id);

-- Row-level security ---------------------------------------------------------

create or replace function app_owns_farm(f text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_farms where id = f and owner_id = auth.uid()::text);
$$;

alter table app_profiles enable row level security;
alter table app_farms enable row level security;
alter table app_animals enable row level security;
alter table app_records enable row level security;
alter table app_stock enable row level security;
alter table app_listings enable row level security;
alter table app_orders enable row level security;
alter table app_subscriptions enable row level security;
alter table app_notices enable row level security;
alter table app_tasks enable row level security;

-- Profiles: you manage your own. Names show on orders, which copy them.
create policy "own profile" on app_profiles for all to authenticated
  using (id = auth.uid()::text) with check (id = auth.uid()::text);

-- Farms: anyone signed in can see farms (market); owners change their own.
create policy "read farms" on app_farms for select to authenticated using (true);
create policy "own farm insert" on app_farms for insert to authenticated with check (owner_id = auth.uid()::text);
create policy "own farm update" on app_farms for update to authenticated using (owner_id = auth.uid()::text);
create policy "own farm delete" on app_farms for delete to authenticated using (owner_id = auth.uid()::text);

-- Farm-private data.
create policy "own animals" on app_animals for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));
create policy "own records" on app_records for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));
create policy "own stock" on app_stock for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));
create policy "own tasks" on app_tasks for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));
create policy "own subscription" on app_subscriptions for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));

-- Listings: active ones are public to signed-in users; owners manage theirs.
create policy "read listings" on app_listings for select to authenticated using (active or app_owns_farm(farm_id));
create policy "own listings" on app_listings for all to authenticated using (app_owns_farm(farm_id)) with check (app_owns_farm(farm_id));

-- Orders: the buyer and the farm owner can read; the buyer places; both update.
create policy "read orders" on app_orders for select to authenticated using (buyer_id = auth.uid()::text or app_owns_farm(farm_id));
create policy "place order" on app_orders for insert to authenticated with check (buyer_id = auth.uid()::text and status = 'placed');
create policy "update order" on app_orders for update to authenticated using (buyer_id = auth.uid()::text or app_owns_farm(farm_id));

-- Notices: anyone signed in can notify another user (new order, order ready);
-- you read and mark your own.
create policy "send notice" on app_notices for insert to authenticated with check (true);
create policy "read own notices" on app_notices for select to authenticated using (user_id = auth.uid()::text);
create policy "mark own notices" on app_notices for update to authenticated using (user_id = auth.uid()::text);

-- Keep a farm's rating in step with its orders' ratings (buyers can't write farms).
create or replace function app_refresh_farm_rating() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update app_farms f set
    rating_avg = coalesce((select round(avg(rating)::numeric, 1) from app_orders where farm_id = new.farm_id and rating is not null), 0),
    rating_count = (select count(*) from app_orders where farm_id = new.farm_id and rating is not null)
  where f.id = new.farm_id;
  return new;
end;
$$;

drop trigger if exists app_orders_rating on app_orders;
create trigger app_orders_rating after update of rating on app_orders
  for each row execute function app_refresh_farm_rating();
