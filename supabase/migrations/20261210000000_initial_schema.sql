-- Trek Personal Travel Planner - Initial Schema Migration
-- Includes all 7 core tables, foreign key indexes, cascade deletes, and optimized RLS policies.

-- 1. Trips
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  destination text not null,
  center_lat double precision,
  center_lng double precision,
  start_date date not null,
  end_date date not null,
  cover_image text,
  home_currency text default 'CAD',
  local_currency text default 'EUR',
  local_language text default 'en-US',
  timezone text default 'UTC',
  status text default 'upcoming' check (status in ('upcoming', 'archived')),
  notes text,
  created_at timestamptz default now()
);

create index if not exists trips_user_id_idx on public.trips (user_id);

-- 2. Flights & Transit
create table if not exists public.flights (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  type text default 'flight' check (type in ('flight', 'train', 'car', 'transfer')),
  airline text,
  flight_number text,
  departure_airport text not null,
  arrival_airport text not null,
  departure_time timestamptz not null,
  arrival_time timestamptz not null,
  terminal text,
  gate text,
  seat text,
  confirmation_code text,
  notes text
);

create index if not exists flights_trip_id_idx on public.flights (trip_id);

-- 3. Stays (Hotels & Rentals)
create table if not exists public.stays (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  name text not null,
  address text not null,
  lat double precision,
  lng double precision,
  check_in timestamptz not null,
  check_out timestamptz not null,
  confirmation_code text,
  phone text,
  access_codes text,
  wifi_details text,
  cancellation_deadline date,
  notes text
);

create index if not exists stays_trip_id_idx on public.stays (trip_id);

-- 4. Places to Visit (POIs)
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  name text not null,
  category text default 'Sights' check (category in ('Food', 'Sights', 'Nature', 'Museum', 'Nightlife', 'Shopping')),
  address text,
  lat double precision,
  lng double precision,
  priority text default 'must_do' check (priority in ('must_do', 'maybe')),
  visited boolean default false,
  assigned_day date,
  opening_hours text,
  url text,
  notes text
);

create index if not exists places_trip_id_idx on public.places (trip_id);

-- 5. Lists & List Items
create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  is_template boolean default false,
  created_at timestamptz default now()
);

create index if not exists lists_trip_id_idx on public.lists (trip_id);
create index if not exists lists_user_id_idx on public.lists (user_id);

create table if not exists public.list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid references public.lists(id) on delete cascade not null,
  label text not null,
  checked boolean default false,
  sort_order int default 0
);

create index if not exists list_items_list_id_idx on public.list_items (list_id);

-- 6. Custom Phrases
create table if not exists public.custom_phrases (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete cascade not null,
  category text default 'Custom',
  english text not null,
  local_text text not null,
  phonetic text
);

create index if not exists custom_phrases_trip_id_idx on public.custom_phrases (trip_id);

-- ============================================================================
-- Row Level Security (RLS)
-- Using (select auth.uid()) so Postgres evaluates auth.uid() once per query.
-- ============================================================================

alter table public.trips enable row level security;
alter table public.flights enable row level security;
alter table public.stays enable row level security;
alter table public.places enable row level security;
alter table public.lists enable row level security;
alter table public.list_items enable row level security;
alter table public.custom_phrases enable row level security;

-- Trips policies
create policy "Users manage their own trips"
  on public.trips
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Flights policies (scoped via parent trip)
create policy "Users manage flights for their trips"
  on public.flights
  for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = flights.trip_id
        and trips.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.trips
      where trips.id = flights.trip_id
        and trips.user_id = (select auth.uid())
    )
  );

-- Stays policies (scoped via parent trip)
create policy "Users manage stays for their trips"
  on public.stays
  for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = stays.trip_id
        and trips.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.trips
      where trips.id = stays.trip_id
        and trips.user_id = (select auth.uid())
    )
  );

-- Places policies (scoped via parent trip)
create policy "Users manage places for their trips"
  on public.places
  for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = places.trip_id
        and trips.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.trips
      where trips.id = places.trip_id
        and trips.user_id = (select auth.uid())
    )
  );

-- Lists policies
create policy "Users manage their own lists"
  on public.lists
  for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- List items policies (scoped via parent list)
create policy "Users manage items in their own lists"
  on public.list_items
  for all
  using (
    exists (
      select 1 from public.lists
      where lists.id = list_items.list_id
        and lists.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.lists
      where lists.id = list_items.list_id
        and lists.user_id = (select auth.uid())
    )
  );

-- Custom phrases policies (scoped via parent trip)
create policy "Users manage custom phrases for their trips"
  on public.custom_phrases
  for all
  using (
    exists (
      select 1 from public.trips
      where trips.id = custom_phrases.trip_id
        and trips.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.trips
      where trips.id = custom_phrases.trip_id
        and trips.user_id = (select auth.uid())
    )
  );
