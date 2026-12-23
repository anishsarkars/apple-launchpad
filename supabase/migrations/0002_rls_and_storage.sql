-- ============================================================================
-- Launchpad (Apple App Discovery Platform)
-- Migration 0002: Row Level Security (RLS) & Storage Policies
-- ============================================================================

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'active'
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.developers enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.apps enable row level security;
alter table public.app_platforms enable row level security;
alter table public.app_tags enable row level security;
alter table public.votes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.comments enable row level security;
alter table public.collections enable row level security;
alter table public.collection_apps enable row level security;
alter table public.submissions enable row level security;
alter table public.reports enable row level security;
alter table public.featured_apps enable row level security;
alter table public.notifications enable row level security;

-- profiles
create policy "Public profiles readable" on public.profiles
  for select using (status = 'active' or auth.uid() = id or public.is_admin());
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (
    (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()))
    or public.is_admin()
  );

-- developers
create policy "Developers readable by all" on public.developers
  for select using (true);
create policy "Authenticated users can create developer record" on public.developers
  for insert with check (public.is_active_user());
create policy "Verified owners or admins can update developers" on public.developers
  for update using (
    (owner_user_id = auth.uid() and is_verified = true) or public.is_admin()
  );
create policy "Admins can delete developers" on public.developers
  for delete using (public.is_admin());

-- categories & tags
create policy "Categories readable by all" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all using (public.is_admin());
create policy "Tags readable by all" on public.tags for select using (true);
create policy "Authenticated users create tags" on public.tags for insert with check (public.is_active_user());
create policy "Admins manage tags" on public.tags for update using (public.is_admin());
create policy "Admins delete tags" on public.tags for delete using (public.is_admin());

-- apps
create policy "Approved apps readable by all" on public.apps
  for select using (status = 'approved' or submitted_by = auth.uid() or public.is_admin());
create policy "Authenticated users submit apps" on public.apps
  for insert with check (public.is_active_user() and submitted_by = auth.uid() and status in ('draft', 'pending'));
create policy "Owners update pending/approved owned apps or admins" on public.apps
  for update using (
    public.is_admin()
    or (submitted_by = auth.uid() and status in ('draft', 'pending'))
    or exists (
      select 1 from public.developers d
      where d.id = apps.developer_id and d.owner_user_id = auth.uid() and d.is_verified = true
    )
  );
create policy "Admins delete apps" on public.apps for delete using (public.is_admin());

-- app_platforms & app_tags
create policy "App platforms readable" on public.app_platforms for select using (true);
create policy "App platforms managed by submitter/owner/admin" on public.app_platforms
  for all using (
    public.is_admin() or exists (
      select 1 from public.apps a where a.id = app_id and a.submitted_by = auth.uid()
    )
  );
create policy "App tags readable" on public.app_tags for select using (true);
create policy "App tags managed by submitter/owner/admin" on public.app_tags
  for all using (
    public.is_admin() or exists (
      select 1 from public.apps a where a.id = app_id and a.submitted_by = auth.uid()
    )
  );

-- votes & bookmarks
create policy "Votes readable" on public.votes for select using (true);
create policy "Users manage own votes" on public.votes
  for insert with check (public.is_active_user() and user_id = auth.uid());
create policy "Users remove own votes" on public.votes
  for delete using (user_id = auth.uid());

create policy "Users read own bookmarks" on public.bookmarks
  for select using (user_id = auth.uid() or public.is_admin());
create policy "Users add own bookmarks" on public.bookmarks
  for insert with check (public.is_active_user() and user_id = auth.uid());
create policy "Users remove own bookmarks" on public.bookmarks
  for delete using (user_id = auth.uid());

-- comments
create policy "Comments readable" on public.comments for select using (true);
create policy "Active users post comments" on public.comments
  for insert with check (public.is_active_user() and user_id = auth.uid());
create policy "Authors or admins update comments" on public.comments
  for update using (user_id = auth.uid() or public.is_admin());
create policy "Authors or admins delete comments" on public.comments
  for delete using (user_id = auth.uid() or public.is_admin());

-- collections & collection_apps
create policy "Public or owned collections readable" on public.collections
  for select using (is_public = true or user_id = auth.uid() or public.is_admin());
create policy "Active users create collections" on public.collections
  for insert with check (public.is_active_user() and user_id = auth.uid());
create policy "Owners or admins manage collections" on public.collections
  for update using (user_id = auth.uid() or public.is_admin());
create policy "Owners or admins delete collections" on public.collections
  for delete using (user_id = auth.uid() or public.is_admin());

create policy "Collection apps follow collection visibility" on public.collection_apps
  for select using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and (c.is_public = true or c.user_id = auth.uid() or public.is_admin())
    )
  );
create policy "Collection owners manage collection apps" on public.collection_apps
  for all using (
    public.is_admin() or exists (
      select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid()
    )
  );

-- submissions
create policy "Submitters and admins read submissions" on public.submissions
  for select using (submitter_id = auth.uid() or public.is_admin());
create policy "Submitters create submissions" on public.submissions
  for insert with check (public.is_active_user() and submitter_id = auth.uid());
create policy "Admins review submissions" on public.submissions
  for update using (public.is_admin());

-- reports
create policy "Reporters and admins read reports" on public.reports
  for select using (reporter_id = auth.uid() or public.is_admin());
create policy "Authenticated users file reports" on public.reports
  for insert with check (public.is_active_user() and reporter_id = auth.uid());
create policy "Admins resolve reports" on public.reports
  for update using (public.is_admin());

-- featured_apps
create policy "Featured apps readable by all" on public.featured_apps for select using (true);
create policy "Admins manage featured apps" on public.featured_apps for all using (public.is_admin());

-- notifications
create policy "Users read own notifications" on public.notifications
  for select using (user_id = auth.uid());
create policy "Users mark own notifications read" on public.notifications
  for update using (user_id = auth.uid());
create policy "Admins insert notifications" on public.notifications
  for insert with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- Storage bucket for app icons, screenshots, and user avatars
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'app-assets',
  'app-assets',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

create policy "Public read access on app-assets"
  on storage.objects for select
  using (bucket_id = 'app-assets');

create policy "Authenticated upload to own folder in app-assets"
  on storage.objects for insert
  with check (
    bucket_id = 'app-assets'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Owners or admins delete app-assets"
  on storage.objects for delete
  using (
    bucket_id = 'app-assets'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );
