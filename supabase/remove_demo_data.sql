-- Safe cleanup script to remove all seeded demo entries before production launch.
-- Non-demo user submissions, real accounts, and custom categories remain intact.

delete from public.featured_apps
where app_id in (select id from public.apps where is_demo = true);

delete from public.collections where is_demo = true;
delete from public.apps where is_demo = true;
delete from public.developers where is_demo = true;
