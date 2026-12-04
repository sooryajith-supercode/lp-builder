-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.

-- Website details + typography (always exactly one row, id = 1)
create table if not exists public.settings (
  id          int primary key default 1 check (id = 1),
  site        jsonb not null,
  typography  jsonb not null
);

create table if not exists public.blocks (
  id          text primary key,
  seq         bigint generated always as identity,  -- keeps display order
  name        text not null,
  type        text not null default 'custom',
  global      boolean not null default false,
  position    text not null default 'bottom',
  tree        jsonb not null default '[]'::jsonb,
  updated_at  timestamptz not null default now()
);

create table if not exists public.pages (
  id             text primary key,
  seq            bigint generated always as identity,  -- newest first in the dashboard
  name           text not null,
  slug           text not null unique,
  type           text not null default 'landing',
  status         text not null default 'draft',
  live           boolean not null default false,
  draft          jsonb not null default '[]'::jsonb,
  published      jsonb,
  preview_token  text not null,
  visits         int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists pages_seq_idx on public.pages (seq desc);

-- Lock the tables down. The app talks to Supabase only from the server with the
-- service role key, which bypasses RLS. No policies = nobody else can read/write.
alter table public.settings enable row level security;
alter table public.blocks   enable row level security;
alter table public.pages    enable row level security;

-- Let the server's secret key (service_role) use the tables through the API.
-- Newer Supabase projects don't grant this automatically for tables made in the SQL Editor.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.settings, public.blocks, public.pages to service_role;
