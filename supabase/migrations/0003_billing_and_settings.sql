-- ============================================================================
-- Migration 0003: site settings, paid promotions, rate limits, base categories
-- ============================================================================

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- One row per checkout. Only the Dodo webhook may move an order to 'paid'.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  app_id uuid references public.apps(id) on delete set null,
  plan text not null,
  product_id text not null,
  duration_days integer not null check (duration_days > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  checkout_session_id text,
  payment_id text unique,
  amount integer,
  currency text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index idx_orders_app on public.orders(app_id, created_at desc);
create index idx_orders_user on public.orders(user_id, created_at desc);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  order_id uuid unique not null references public.orders(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check (ends_at > starts_at)
);
create index idx_promotions_app on public.promotions(app_id, ends_at desc);

create table public.rate_limits (
  key text primary key,
  count integer not null,
  resets_at timestamptz not null
);

alter table public.site_settings enable row level security;
alter table public.orders enable row level security;
alter table public.promotions enable row level security;
alter table public.rate_limits enable row level security;
revoke all on public.site_settings, public.orders, public.promotions, public.rate_limits from anon, authenticated;

insert into public.categories (slug, name, description, sort_order) values
  ('productivity', 'Productivity', 'Task managers, launchers, calendars, and focus tools.', 1),
  ('developer-tools', 'Developer Tools', 'Editors, terminals, API clients, and native Apple dev utilities.', 2),
  ('design', 'Design', 'Vector graphics, UI prototyping, color, and typography tools.', 3),
  ('utilities', 'Utilities', 'Menu bar helpers, window managers, and everyday essentials.', 4),
  ('ai', 'AI', 'On-device ML and thoughtful AI assistants built for Apple Silicon.', 5),
  ('photography', 'Photography', 'Manual cameras, RAW editors, and photo library tools.', 6),
  ('video-audio', 'Video & Audio', 'Media players, podcast tools, and audio recorders.', 7),
  ('finance', 'Finance', 'Personal budgeting, expense tracking, and portfolio apps.', 8),
  ('education', 'Education', 'Flashcards, language learning, and reference apps.', 9),
  ('lifestyle', 'Lifestyle', 'Travel, weather, cooking, and intentional living.', 10),
  ('health-fitness', 'Health & Fitness', 'Workout tracking, sleep, mindfulness, and HealthKit companions.', 11),
  ('communication', 'Communication', 'Social clients, email, and messaging apps.', 12),
  ('entertainment', 'Entertainment', 'Reading, podcasts, music, and indie media.', 13),
  ('security-privacy', 'Security & Privacy', 'Firewalls, password managers, and privacy utilities.', 14),
  ('writing', 'Writing', 'Markdown editors, journals, and distraction-free notebooks.', 15),
  ('other', 'Other', 'Unique applications that defy neat categories.', 16)
on conflict (slug) do nothing;
