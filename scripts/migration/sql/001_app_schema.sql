-- 001: additive application schema for Neon. Idempotent. The verified import columns are NOT altered or removed.

-- ---- properties: additive columns --------------------------------------------------------------
alter table public.properties add column if not exists availability text not null default 'active';
alter table public.properties add column if not exists updated_at timestamptz;
alter table public.properties add column if not exists area_slug text;
alter table public.properties add column if not exists video_provider text;
alter table public.properties add column if not exists video_key text;
alter table public.properties add column if not exists video_poster_key text;
alter table public.properties add column if not exists video_status text;

update public.properties set updated_at = created_at where updated_at is null;
alter table public.properties alter column updated_at set default now();
alter table public.properties alter column updated_at set not null;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'properties_availability_check') then
    alter table public.properties add constraint properties_availability_check
      check (availability in ('active','under_offer','sold','rented','hidden'));
  end if;
end $$;

create index if not exists idx_properties_area on public.properties (area_slug);
create index if not exists idx_properties_created on public.properties (created_at desc);
create index if not exists idx_properties_availability on public.properties (availability);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trg_properties_updated on public.properties;
create trigger trg_properties_updated before update on public.properties
  for each row execute function public.set_updated_at();

-- ---- admin access --------------------------------------------------------------------------------
create table if not exists public.admin_users (
  email text primary key,
  role text not null check (role in ('owner','editor')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_login_codes (
  id bigserial primary key,
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  used boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_admin_login_codes_email on public.admin_login_codes (email, created_at desc);

create table if not exists public.admin_sessions (
  token_hash text primary key,
  email text not null,
  role text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen timestamptz not null default now(),
  user_agent text,
  revoked boolean not null default false
);
create index if not exists idx_admin_sessions_email on public.admin_sessions (email);

-- ---- enquiries (leads) ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text not null,
  purpose text,
  property_type text,
  message text not null,
  property_id text,
  source text not null default 'contact-form',
  consent boolean not null default false,
  status text not null default 'new' check (status in ('new','contacted','closed','spam')),
  notes text,
  ip_hash text,
  user_agent text
);
create index if not exists idx_enquiries_created on public.enquiries (created_at desc);
create index if not exists idx_enquiries_status on public.enquiries (status);

-- ---- media accounting (storage meter) -----------------------------------------------------------
create table if not exists public.media (
  key text primary key,
  kind text not null check (kind in ('original','variant','video','poster')),
  bytes bigint not null,
  width int,
  height int,
  property_id text,
  created_at timestamptz not null default now()
);
create index if not exists idx_media_kind on public.media (kind);

-- ---- rate limiting and audit ---------------------------------------------------------------------
create table if not exists public.rate_limits (
  bucket text not null,
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (bucket, key, window_start)
);

create table if not exists public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb
);
create index if not exists idx_audit_log_at on public.audit_log (at desc);
