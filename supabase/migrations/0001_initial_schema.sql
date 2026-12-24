-- ============================================================================
-- Launchpad (Apple App Discovery Platform)
-- Migration 0001: Initial PostgreSQL / Supabase Schema
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('user', 'developer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type account_status as enum ('active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type apple_platform as enum ('macos', 'iphone', 'ipad', 'universal');
exception when duplicate_object then null; end $$;

do $$ begin
  create type pricing_model as enum ('free', 'paid', 'freemium', 'subscription', 'free_trial');
exception when duplicate_object then null; end $$;

do $$ begin
  create type app_status as enum ('draft', 'pending', 'approved', 'rejected', 'unpublished');
exception when duplicate_object then null; end $$;

do $$ begin
  create type report_target_type as enum ('app', 'comment');
exception when duplicate_object then null; end $$;

do $$ begin
  create type report_status as enum ('open', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 1. profiles (linked to auth.users in Supabase)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  username text unique not null,
  full_name text not null,
  avatar_url text,
  bio text default '',
  website_url text,
  twitter_handle text,
  github_handle text,
  role user_role not null default 'user',
  status account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles(username);
create index if not exists idx_profiles_role on public.profiles(role);

-- ----------------------------------------------------------------------------
-- 2. developers
-- ----------------------------------------------------------------------------
create table if not exists public.developers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references public.profiles(id) on delete set null,
  slug text unique not null,
  name text not null,
  avatar_url text,
  description text default '',
  website_url text,
  twitter_url text,
  github_url text,
  is_verified boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_developers_slug on public.developers(slug);
create index if not exists idx_developers_owner on public.developers(owner_user_id);

-- ----------------------------------------------------------------------------
-- 3. categories
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text unique not null,
  description text default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. tags
-- ----------------------------------------------------------------------------
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text unique not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. apps
-- ----------------------------------------------------------------------------
create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text not null,
  description text not null,
  icon_url text not null,
  screenshots jsonb not null default '[]'::jsonb,
  video_url text,
  category_id uuid not null references public.categories(id) on delete restrict,
  developer_id uuid not null references public.developers(id) on delete restrict,
  submitted_by uuid references public.profiles(id) on delete set null,
  pricing_model pricing_model not null default 'free',
  price_display text,
  is_price_verified boolean not null default false,
  website_url text not null,
  app_store_url text,
  mac_app_store_url text,
  version text,
  last_verified_at timestamptz,
  status app_status not null default 'pending',
  is_hidden_gem boolean not null default false,
  is_demo boolean not null default false,
  upvote_count integer not null default 0,
  bookmark_count integer not null default 0,
  comment_count integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_apps_slug on public.apps(slug);
create index if not exists idx_apps_status_published on public.apps(status, published_at desc);
create index if not exists idx_apps_category on public.apps(category_id);
create index if not exists idx_apps_developer on public.apps(developer_id);
create index if not exists idx_apps_upvotes on public.apps(upvote_count desc);

-- ----------------------------------------------------------------------------
-- 6. app_platforms
-- ----------------------------------------------------------------------------
create table if not exists public.app_platforms (
  app_id uuid not null references public.apps(id) on delete cascade,
  platform apple_platform not null,
  primary key (app_id, platform)
);

create index if not exists idx_app_platforms_platform on public.app_platforms(platform);

-- ----------------------------------------------------------------------------
-- 7. app_tags
-- ----------------------------------------------------------------------------
create table if not exists public.app_tags (
  app_id uuid not null references public.apps(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (app_id, tag_id)
);

create index if not exists idx_app_tags_tag on public.app_tags(tag_id);

-- ----------------------------------------------------------------------------
-- 8. votes (one active upvote per user per app)
-- ----------------------------------------------------------------------------
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  app_id uuid not null references public.apps(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, app_id)
);

create index if not exists idx_votes_app_created on public.votes(app_id, created_at desc);
create index if not exists idx_votes_user on public.votes(user_id);

-- ----------------------------------------------------------------------------
-- 9. bookmarks
-- ----------------------------------------------------------------------------
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  app_id uuid not null references public.apps(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, app_id)
);

create index if not exists idx_bookmarks_user on public.bookmarks(user_id);

-- ----------------------------------------------------------------------------
-- 10. comments (threaded discussions)
-- ----------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_app on public.comments(app_id, created_at asc);
create index if not exists idx_comments_parent on public.comments(parent_id);

-- ----------------------------------------------------------------------------
-- 11. collections
-- ----------------------------------------------------------------------------
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_public boolean not null default true,
  is_curated boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_collections_slug on public.collections(slug);
create index if not exists idx_collections_user on public.collections(user_id);

-- ----------------------------------------------------------------------------
-- 12. collection_apps
-- ----------------------------------------------------------------------------
create table if not exists public.collection_apps (
  collection_id uuid not null references public.collections(id) on delete cascade,
  app_id uuid not null references public.apps(id) on delete cascade,
  note text default '',
  sort_order integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (collection_id, app_id)
);

-- ----------------------------------------------------------------------------
-- 13. submissions (workflow & audit log for user/developer app submissions)
-- ----------------------------------------------------------------------------
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.apps(id) on delete cascade,
  submitter_id uuid not null references public.profiles(id) on delete cascade,
  status app_status not null default 'pending',
  submission_notes text default '',
  reviewer_id uuid references public.profiles(id) on delete set null,
  reviewer_notes text default '',
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_submissions_submitter on public.submissions(submitter_id);
create index if not exists idx_submissions_status on public.submissions(status, created_at desc);

-- ----------------------------------------------------------------------------
-- 14. reports (app metadata & comment moderation reports)
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  target_type report_target_type not null,
  target_app_id uuid references public.apps(id) on delete cascade,
  target_comment_id uuid references public.comments(id) on delete cascade,
  reason text not null,
  details text default '',
  status report_status not null default 'open',
  resolved_by uuid references public.profiles(id) on delete set null,
  resolution_note text default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_reports_status on public.reports(status, created_at desc);

-- ----------------------------------------------------------------------------
-- 15. featured_apps
-- ----------------------------------------------------------------------------
create table if not exists public.featured_apps (
  id uuid primary key default gen_random_uuid(),
  app_id uuid unique not null references public.apps(id) on delete cascade,
  featured_order integer not null default 0,
  editorial_note text default '',
  featured_by uuid references public.profiles(id) on delete set null,
  featured_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 16. notifications
-- ----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

-- ----------------------------------------------------------------------------
-- Triggers & Counter Functions
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger trg_developers_updated before update on public.developers
  for each row execute function public.touch_updated_at();
create trigger trg_apps_updated before update on public.apps
  for each row execute function public.touch_updated_at();
create trigger trg_comments_updated before update on public.comments
  for each row execute function public.touch_updated_at();
create trigger trg_collections_updated before update on public.collections
  for each row execute function public.touch_updated_at();
create trigger trg_submissions_updated before update on public.submissions
  for each row execute function public.touch_updated_at();

create or replace function public.sync_app_vote_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.apps set upvote_count = upvote_count + 1 where id = new.app_id;
  elsif tg_op = 'DELETE' then
    update public.apps set upvote_count = greatest(0, upvote_count - 1) where id = old.app_id;
  end if;
  return null;
end;
$$;

create trigger trg_votes_sync after insert or delete on public.votes
  for each row execute function public.sync_app_vote_count();

create or replace function public.sync_app_bookmark_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.apps set bookmark_count = bookmark_count + 1 where id = new.app_id;
  elsif tg_op = 'DELETE' then
    update public.apps set bookmark_count = greatest(0, bookmark_count - 1) where id = old.app_id;
  end if;
  return null;
end;
$$;

create trigger trg_bookmarks_sync after insert or delete on public.bookmarks
  for each row execute function public.sync_app_bookmark_count();

-- Auto-create profile when a user signs up via Supabase Auth (Email or Apple)
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_username text;
  candidate text;
begin
  base_username := regexp_replace(
    lower(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'user')),
    '[^a-z0-9_]',
    '',
    'g'
  );
  base_username := substr(base_username, 1, 19);
  if length(base_username) < 3 then
    base_username := 'user_' || substr(new.id::text, 1, 6);
  end if;
  candidate := base_username;
  if exists (select 1 from public.profiles where username = candidate) then
    candidate := base_username || '_' || substr(new.id::text, 1, 4);
  end if;

  insert into public.profiles (id, email, username, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@privaterelay.appleid.com'),
    candidate,
    substr(coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'name', candidate), 1, 80),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
