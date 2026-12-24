-- ============================================================================
-- Migration 0005: weekly launches
-- Every app launches on a Monday (UTC) and competes for upvotes until Sunday.
-- ============================================================================

alter table public.apps
  add column launch_week date
    check (extract(isodow from launch_week) = 1),
  -- Set once when the week closes, so later votes cannot change a result.
  add column launch_rank integer,
  add column launch_votes integer,
  add column launch_announced boolean not null default false;

create index idx_apps_launch_week on public.apps(launch_week);

-- People who asked to hear when an upcoming app launches.
create table public.launch_reminders (
  user_id uuid not null references public.profiles(id) on delete cascade,
  app_id uuid not null references public.apps(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, app_id)
);

create index idx_launch_reminders_app on public.launch_reminders(app_id);

-- Only the server reads this table; it connects as the owner.
alter table public.launch_reminders enable row level security;
