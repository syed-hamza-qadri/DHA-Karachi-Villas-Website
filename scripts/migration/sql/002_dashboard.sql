-- 002: admin dashboard support. Additive and idempotent.

create table if not exists public.emails (
  id uuid primary key default gen_random_uuid(),
  direction text not null check (direction in ('in','out')),
  resend_id text unique,
  message_id text,
  in_reply_to text,
  from_addr text not null,
  from_name text,
  to_addrs text[] not null default '{}',
  cc_addrs text[] not null default '{}',
  bcc_addrs text[] not null default '{}',
  reply_to text,
  subject text not null default '',
  body_text text,
  body_html text,
  status text not null default 'received' check (status in ('received','sent','failed')),
  error text,
  is_read boolean not null default false,
  archived boolean not null default false,
  sent_by text,
  template text,
  enquiry_id uuid,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists idx_emails_dir_time on public.emails (direction, received_at desc);
create index if not exists idx_emails_unread on public.emails (direction, is_read) where direction = 'in';

-- First-party page speed samples (no personal data: path, timings, device class)
create table if not exists public.page_metrics (
  id bigserial primary key,
  at timestamptz not null default now(),
  path text not null,
  ttfb int,
  fcp int,
  lcp int,
  load int,
  cls numeric(6,3),
  device text
);
create index if not exists idx_page_metrics_path_time on public.page_metrics (path, at desc);
create index if not exists idx_page_metrics_time on public.page_metrics (at desc);

alter table public.admin_users add column if not exists created_by text;
alter table public.admin_users add column if not exists last_login_at timestamptz;
