-- ============================================================================
-- El Hamza Auto (الهمزة أوطو) — Supabase PostgreSQL Schema & Security Policies
-- 100% Free-Tier Compatible (Postgres + Storage + RPC Functions)
-- Run this entire script once in the Supabase SQL Editor.
-- ============================================================================

-- 1. Required Extensions
create extension if not exists pgcrypto;

-- 2. Tables
-- Public car listings (NO phone numbers or secret codes stored in this table)
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 4 and 140),
  brand text not null check (char_length(brand) between 2 and 50),
  model text not null check (char_length(model) between 1 and 60),
  year integer not null check (year between 1970 and 2027),
  price_mad integer not null check (price_mad >= 5000 and price_mad <= 20000000),
  mileage_km integer not null check (mileage_km >= 0 and mileage_km <= 2000000),
  fuel text not null check (fuel in ('diesel', 'petrol', 'hybrid', 'electric')),
  gearbox text not null check (gearbox in ('manual', 'automatic')),
  color text not null default '',
  owners_count integer not null default 1 check (owners_count between 1 and 20),
  condition text not null default 'good' check (condition in ('new', 'excellent', 'good', 'fair')),
  description text not null default '' check (char_length(description) <= 3000),
  city text not null check (char_length(city) between 2 and 60),
  seller_name text not null check (char_length(seller_name) between 2 and 60),
  images text[] not null default '{}',
  cover_index integer not null default 0 check (cover_index >= 0 and cover_index < 8),
  status text not null default 'active' check (status in ('active', 'hidden', 'expired')),
  is_featured boolean not null default false,
  renewed_once boolean not null default false,
  views_count integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days')
);

-- Private seller phone/WhatsApp table (prevents bulk REST scraping of phone numbers)
create table if not exists public.listing_contacts (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  phone text not null check (phone ~ '^(06|07)[0-9]{8}$'),
  whatsapp text check (whatsapp is null or whatsapp = '' or whatsapp ~ '^(06|07)[0-9]{8}$'),
  created_at timestamptz not null default now()
);

-- Private hashed 6-digit seller management codes
create table if not exists public.listing_secrets (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  secret_code_hash text not null
);

-- Ad abuse / spam reports
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  reason text not null check (reason in ('spam', 'fake_price', 'already_sold', 'wrong_info', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- App settings (stores bcrypt-hashed admin password; never readable publicly)
create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- 3. Indexes for Fast Search & Filtering
create index if not exists idx_listings_active_feed
  on public.listings (is_featured desc, created_at desc)
  where status = 'active';

create index if not exists idx_listings_expires_at
  on public.listings (expires_at);

create index if not exists idx_listings_brand_model
  on public.listings (brand, model);

create index if not exists idx_listings_city
  on public.listings (city);

create index if not exists idx_listings_price
  on public.listings (price_mad);

create index if not exists idx_listing_contacts_phone
  on public.listing_contacts (phone);

create index if not exists idx_reports_listing_id
  on public.reports (listing_id);

-- 4. Row Level Security (RLS)
alter table public.listings enable row level security;
alter table public.listing_contacts enable row level security;
alter table public.listing_secrets enable row level security;
alter table public.reports enable row level security;
alter table public.app_settings enable row level security;

-- Public can ONLY read active, non-expired listings
drop policy if exists "Public can read active unexpired listings" on public.listings;
create policy "Public can read active unexpired listings"
  on public.listings
  for select
  to anon, authenticated
  using (status = 'active' and expires_at > now());

-- Anyone can submit a report on an active listing
drop policy if exists "Anyone can report active listings" on public.reports;
create policy "Anyone can report active listings"
  on public.reports
  for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id and l.status = 'active' and l.expires_at > now()
    )
  );

-- No direct public SELECT/INSERT/UPDATE/DELETE on listing_contacts, listing_secrets, or app_settings.
-- All mutations & protected reads happen via SECURITY DEFINER RPC functions below.

-- 5. Helper: Normalize Moroccan Phone Numbers (+212 / 00212 / spaces -> 06xxxxxxxx)
create or replace function public.normalize_morocco_phone(p_input text)
returns text
language plpgsql
immutable
as $$
declare
  cleaned text;
begin
  cleaned := regexp_replace(coalesce(p_input, ''), '[^0-9]', '', 'g');
  if cleaned like '00212%' then
    cleaned := '0' || substr(cleaned, 6);
  elsif cleaned like '212%' then
    cleaned := '0' || substr(cleaned, 4);
  end if;
  return cleaned;
end;
$$;

-- 6. RPC: Create Listing (Enforces 3 active ads max per phone + 60s rate limit + 6-digit secret code)
create or replace function public.create_car_listing(
  p_brand text,
  p_model text,
  p_year integer,
  p_price_mad integer,
  p_mileage_km integer,
  p_fuel text,
  p_gearbox text,
  p_color text,
  p_owners_count integer,
  p_condition text,
  p_description text,
  p_city text,
  p_seller_name text,
  p_phone text,
  p_whatsapp text,
  p_images text[],
  p_cover_index integer default 0,
  p_secret_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_whatsapp text;
  v_active_count integer;
  v_recent_count integer;
  v_code text;
  v_title text;
  v_listing_id uuid;
begin
  v_phone := public.normalize_morocco_phone(p_phone);
  if v_phone !~ '^(06|07)[0-9]{8}$' then
    raise exception 'INVALID_PHONE';
  end if;

  if coalesce(trim(p_whatsapp), '') <> '' then
    v_whatsapp := public.normalize_morocco_phone(p_whatsapp);
    if v_whatsapp !~ '^(06|07)[0-9]{8}$' then
      raise exception 'INVALID_WHATSAPP';
    end if;
  else
    v_whatsapp := v_phone;
  end if;

  -- Enforce max 3 active non-expired ads per phone number
  select count(*) into v_active_count
  from public.listing_contacts lc
  join public.listings l on l.id = lc.listing_id
  where lc.phone = v_phone
    and l.status = 'active'
    and l.expires_at > now();

  if v_active_count >= 3 then
    raise exception 'MAX_ADS_REACHED';
  end if;

  -- Basic rate limit: max 1 ad per 60 seconds per phone number
  select count(*) into v_recent_count
  from public.listing_contacts lc
  where lc.phone = v_phone
    and lc.created_at > (now() - interval '60 seconds');

  if v_recent_count > 0 then
    raise exception 'RATE_LIMITED';
  end if;

  if coalesce(array_length(p_images, 1), 0) > 8 then
    raise exception 'TOO_MANY_IMAGES';
  end if;

  -- Only accept images hosted in our own Supabase Storage bucket (blocks external/malicious URLs)
  if exists (
    select 1 from unnest(coalesce(p_images, '{}')) as img
    where img not like 'https://%/storage/v1/object/public/car-images/%'
  ) then
    raise exception 'INVALID_IMAGE_URL';
  end if;

  -- Always generate the 6-digit secret code on the server with a cryptographically
  -- secure source (the p_secret_code parameter is kept only for backwards compatibility and ignored).
  v_code := ((('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 900000 + 100000)::text;

  v_title := trim(p_brand) || ' ' || trim(p_model) || ' ' || p_year::text;

  insert into public.listings (
    title, brand, model, year, price_mad, mileage_km, fuel, gearbox,
    color, owners_count, condition, description, city, seller_name,
    images, cover_index, status, expires_at
  ) values (
    v_title, trim(p_brand), trim(p_model), p_year, p_price_mad, p_mileage_km, p_fuel, p_gearbox,
    coalesce(trim(p_color), ''), coalesce(p_owners_count, 1), coalesce(p_condition, 'good'),
    coalesce(trim(p_description), ''), trim(p_city), trim(p_seller_name),
    coalesce(p_images, '{}'), greatest(0, least(coalesce(p_cover_index, 0), 7)),
    'active', now() + interval '7 days'
  )
  returning id into v_listing_id;

  insert into public.listing_contacts (listing_id, phone, whatsapp)
  values (v_listing_id, v_phone, v_whatsapp);

  insert into public.listing_secrets (listing_id, secret_code_hash)
  values (v_listing_id, crypt(v_code, gen_salt('bf')));

  return jsonb_build_object(
    'id', v_listing_id,
    'secret_code', v_code,
    'expires_at', (now() + interval '7 days')
  );
end;
$$;

-- 7. RPC: Reveal Seller Contact on Demand (Anti-Scraping)
create or replace function public.get_listing_contact(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text;
  v_whatsapp text;
begin
  select lc.phone, lc.whatsapp
  into v_phone, v_whatsapp
  from public.listing_contacts lc
  join public.listings l on l.id = lc.listing_id
  where l.id = p_listing_id
    and l.status = 'active'
    and l.expires_at > now();

  if v_phone is null then
    raise exception 'LISTING_NOT_FOUND';
  end if;

  return jsonb_build_object(
    'phone', v_phone,
    'whatsapp', coalesce(v_whatsapp, v_phone)
  );
end;
$$;

-- 8. RPC: Increment View Count Safely
create or replace function public.increment_listing_views(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.listings
  set views_count = views_count + 1
  where id = p_listing_id
    and status = 'active'
    and expires_at > now();
end;
$$;

-- 9. Seller Self-Service Management RPCs (Phone + 6-digit Secret Code)
create or replace function public.manage_verify_listing(
  p_phone text,
  p_secret_code text
)
returns table (
  id uuid,
  title text,
  brand text,
  model text,
  year integer,
  price_mad integer,
  mileage_km integer,
  fuel text,
  gearbox text,
  color text,
  owners_count integer,
  condition text,
  description text,
  city text,
  seller_name text,
  images text[],
  cover_index integer,
  status text,
  is_featured boolean,
  renewed_once boolean,
  views_count integer,
  created_at timestamptz,
  expires_at timestamptz,
  phone text,
  whatsapp text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
begin
  v_phone := public.normalize_morocco_phone(p_phone);
  return query
  select
    l.id, l.title, l.brand, l.model, l.year, l.price_mad, l.mileage_km,
    l.fuel, l.gearbox, l.color, l.owners_count, l.condition, l.description,
    l.city, l.seller_name, l.images, l.cover_index, l.status, l.is_featured,
    l.renewed_once, l.views_count, l.created_at, l.expires_at,
    lc.phone, lc.whatsapp
  from public.listings l
  join public.listing_contacts lc on lc.listing_id = l.id
  join public.listing_secrets ls on ls.listing_id = l.id
  where lc.phone = v_phone
    and ls.secret_code_hash = crypt(trim(p_secret_code), ls.secret_code_hash)
  order by l.created_at desc;
end;
$$;

create or replace function public.manage_update_listing(
  p_listing_id uuid,
  p_phone text,
  p_secret_code text,
  p_price_mad integer,
  p_mileage_km integer,
  p_color text,
  p_condition text,
  p_city text,
  p_seller_name text,
  p_whatsapp text,
  p_description text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_whatsapp text;
  v_authorized boolean;
begin
  v_phone := public.normalize_morocco_phone(p_phone);
  if coalesce(trim(p_whatsapp), '') <> '' then
    v_whatsapp := public.normalize_morocco_phone(p_whatsapp);
    if v_whatsapp !~ '^(06|07)[0-9]{8}$' then
      raise exception 'INVALID_WHATSAPP';
    end if;
  else
    v_whatsapp := v_phone;
  end if;

  select exists (
    select 1
    from public.listing_contacts lc
    join public.listing_secrets ls on ls.listing_id = lc.listing_id
    where lc.listing_id = p_listing_id
      and lc.phone = v_phone
      and ls.secret_code_hash = crypt(trim(p_secret_code), ls.secret_code_hash)
  ) into v_authorized;

  if not v_authorized then
    raise exception 'UNAUTHORIZED';
  end if;

  update public.listings
  set
    price_mad = p_price_mad,
    mileage_km = p_mileage_km,
    color = coalesce(trim(p_color), ''),
    condition = p_condition,
    city = trim(p_city),
    seller_name = trim(p_seller_name),
    description = coalesce(trim(p_description), '')
  where id = p_listing_id;

  update public.listing_contacts
  set whatsapp = v_whatsapp
  where listing_id = p_listing_id;

  return true;
end;
$$;

create or replace function public.manage_renew_listing(
  p_listing_id uuid,
  p_phone text,
  p_secret_code text
)
returns timestamptz
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_renewed boolean;
  v_new_expiry timestamptz;
begin
  v_phone := public.normalize_morocco_phone(p_phone);

  select l.renewed_once into v_renewed
  from public.listings l
  join public.listing_contacts lc on lc.listing_id = l.id
  join public.listing_secrets ls on ls.listing_id = l.id
  where l.id = p_listing_id
    and lc.phone = v_phone
    and ls.secret_code_hash = crypt(trim(p_secret_code), ls.secret_code_hash);

  if v_renewed is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if v_renewed then
    raise exception 'ALREADY_RENEWED';
  end if;

  v_new_expiry := greatest(now(), (select expires_at from public.listings where id = p_listing_id)) + interval '7 days';

  update public.listings
  set
    expires_at = v_new_expiry,
    renewed_once = true,
    status = case when status = 'hidden' then 'hidden' else 'active' end
  where id = p_listing_id;

  return v_new_expiry;
end;
$$;

create or replace function public.manage_delete_listing(
  p_listing_id uuid,
  p_phone text,
  p_secret_code text
)
returns text[]
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text;
  v_images text[];
begin
  v_phone := public.normalize_morocco_phone(p_phone);

  select l.images into v_images
  from public.listings l
  join public.listing_contacts lc on lc.listing_id = l.id
  join public.listing_secrets ls on ls.listing_id = l.id
  where l.id = p_listing_id
    and lc.phone = v_phone
    and ls.secret_code_hash = crypt(trim(p_secret_code), ls.secret_code_hash);

  if v_images is null then
    raise exception 'UNAUTHORIZED';
  end if;

  delete from public.listings where id = p_listing_id;
  return v_images;
end;
$$;

-- 10. Admin Setup & Verification RPCs
create or replace function public.admin_is_configured()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from public.app_settings where key = 'admin_password_hash');
$$;

-- One-time admin password setup (locks automatically once configured)
create or replace function public.admin_setup_password(p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if char_length(coalesce(p_password, '')) < 6 then
    raise exception 'PASSWORD_TOO_SHORT';
  end if;

  if exists (select 1 from public.app_settings where key = 'admin_password_hash') then
    raise exception 'ADMIN_ALREADY_CONFIGURED';
  end if;

  insert into public.app_settings (key, value)
  values ('admin_password_hash', crypt(p_password, gen_salt('bf')));

  return true;
end;
$$;

-- SECURITY: nobody (not even anon) may call the setup RPC from the browser,
-- otherwise the first visitor to /admin could take over the admin account.
-- Set the admin password once from the Supabase SQL Editor (see README).
revoke execute on function public.admin_setup_password(text) from public, anon, authenticated;

create or replace function public.admin_check_password(p_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select value into v_hash from public.app_settings where key = 'admin_password_hash';
  if v_hash is null then
    return false;
  end if;
  return v_hash = crypt(coalesce(p_password, ''), v_hash);
end;
$$;

create or replace function public.admin_get_all_listings(p_password text)
returns table (
  id uuid,
  title text,
  brand text,
  model text,
  year integer,
  price_mad integer,
  mileage_km integer,
  fuel text,
  gearbox text,
  color text,
  owners_count integer,
  condition text,
  description text,
  city text,
  seller_name text,
  images text[],
  cover_index integer,
  status text,
  is_featured boolean,
  renewed_once boolean,
  views_count integer,
  created_at timestamptz,
  expires_at timestamptz,
  phone text,
  whatsapp text,
  reports_count bigint
)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.admin_check_password(p_password) then
    raise exception 'INVALID_ADMIN_PASSWORD';
  end if;

  return query
  select
    l.id, l.title, l.brand, l.model, l.year, l.price_mad, l.mileage_km,
    l.fuel, l.gearbox, l.color, l.owners_count, l.condition, l.description,
    l.city, l.seller_name, l.images, l.cover_index, l.status, l.is_featured,
    l.renewed_once, l.views_count, l.created_at, l.expires_at,
    lc.phone, lc.whatsapp,
    count(r.id) filter (where r.resolved = false) as reports_count
  from public.listings l
  left join public.listing_contacts lc on lc.listing_id = l.id
  left join public.reports r on r.listing_id = l.id
  group by l.id, lc.phone, lc.whatsapp
  order by l.created_at desc;
end;
$$;

create or replace function public.admin_update_listing(
  p_password text,
  p_listing_id uuid,
  p_status text default null,
  p_is_featured boolean default null
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.admin_check_password(p_password) then
    raise exception 'INVALID_ADMIN_PASSWORD';
  end if;

  update public.listings
  set
    status = coalesce(p_status, status),
    is_featured = coalesce(p_is_featured, is_featured)
  where id = p_listing_id;

  return true;
end;
$$;

create or replace function public.admin_delete_listing(
  p_password text,
  p_listing_id uuid
)
returns text[]
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_images text[];
begin
  if not public.admin_check_password(p_password) then
    raise exception 'INVALID_ADMIN_PASSWORD';
  end if;

  select images into v_images from public.listings where id = p_listing_id;
  delete from public.listings where id = p_listing_id;
  return coalesce(v_images, '{}');
end;
$$;

create or replace function public.admin_get_reports(p_password text)
returns table (
  id uuid,
  listing_id uuid,
  listing_title text,
  reason text,
  details text,
  resolved boolean,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.admin_check_password(p_password) then
    raise exception 'INVALID_ADMIN_PASSWORD';
  end if;

  return query
  select r.id, r.listing_id, l.title, r.reason, r.details, r.resolved, r.created_at
  from public.reports r
  join public.listings l on l.id = r.listing_id
  order by r.resolved asc, r.created_at desc;
end;
$$;

create or replace function public.admin_resolve_report(p_password text, p_report_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.admin_check_password(p_password) then
    raise exception 'INVALID_ADMIN_PASSWORD';
  end if;
  update public.reports set resolved = true where id = p_report_id;
  return true;
end;
$$;

-- 11. Expired Ads Cleanup Function (Returns deleted count & image URLs for Storage removal)
create or replace function public.cleanup_expired_listings()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted_images text[];
  v_deleted_count integer;
begin
  with deleted as (
    delete from public.listings
    where expires_at <= now()
    returning id, images
  )
  select
    count(distinct deleted.id),
    coalesce(array_agg(img) filter (where img is not null), '{}')
  into v_deleted_count, v_deleted_images
  from deleted
  left join lateral unnest(deleted.images) as img on true;

  return jsonb_build_object(
    'deleted_count', coalesce(v_deleted_count, 0),
    'image_urls', coalesce(v_deleted_images, '{}')
  );
end;
$$;

-- Only the admin RPC and pg_cron (postgres role) may run the cleanup directly.
revoke execute on function public.cleanup_expired_listings() from public, anon, authenticated;

create or replace function public.admin_delete_expired(p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.admin_check_password(p_password) then
    raise exception 'INVALID_ADMIN_PASSWORD';
  end if;
  return public.cleanup_expired_listings();
end;
$$;

-- Optional: Automated Daily Cleanup with pg_cron (Uncomment in Supabase if pg_cron is enabled)
-- Note: pg_cron cleans database rows automatically; pair with a Supabase Edge Function
-- using the Storage API if you also want automatic Storage bucket deletion on schedule.
-- select cron.schedule(
--   'elhamza-cleanup-expired-ads',
--   '0 3 * * *', -- Runs every night at 03:00 UTC
--   $$select public.cleanup_expired_listings();$$
-- );

-- 12. Supabase Storage Bucket for Car Photos ("car-images")
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'car-images',
  'car-images',
  true,
  3145728, -- 3 MB max per compressed WebP image
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 3145728,
  allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png'];

drop policy if exists "Public can view car images" on storage.objects;
create policy "Public can view car images"
  on storage.objects
  for select
  to public
  using (bucket_id = 'car-images');

drop policy if exists "Anyone can upload car images" on storage.objects;
create policy "Anyone can upload car images"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'car-images' and (storage.foldername(name))[1] = 'uploads');

-- Helper: is this storage object still used by any listing (any status)?
create or replace function public.is_car_image_referenced(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.listings l, unnest(l.images) as u
    where right(u, char_length(p_name)) = p_name
  );
$$;

-- SECURITY: images can only be deleted once no listing references them anymore.
-- (The app deletes the listing row first through an authenticated RPC, then removes its files.)
drop policy if exists "Anyone can delete uploaded car images" on storage.objects;
drop policy if exists "Delete only unreferenced car images" on storage.objects;
create policy "Delete only unreferenced car images"
  on storage.objects
  for delete
  to anon, authenticated
  using (bucket_id = 'car-images' and not public.is_car_image_referenced(name));
