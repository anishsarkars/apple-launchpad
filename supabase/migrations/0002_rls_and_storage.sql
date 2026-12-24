-- ============================================================================
-- Migration 0002: lock down the public API and create the storage bucket
--
-- The app reads and writes through its own server (DATABASE_URL), which applies
-- all permission checks. Browsers only use Supabase for Auth. RLS is therefore
-- enabled with no policies, so the public anon key cannot read or change rows.
-- ============================================================================

do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon, authenticated;

-- Public bucket for icons, screenshots and avatars. Uploads go through the
-- server (service role) after the file contents are checked.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'app-assets', 'app-assets', true, 5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;
