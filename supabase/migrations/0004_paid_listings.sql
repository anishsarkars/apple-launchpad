-- ============================================================================
-- Migration 0004: listings are paid; promotions are gone
-- An order now pays for the review and listing of one app.
-- ============================================================================

drop table public.promotions;

alter table public.orders
  drop column plan,
  drop column duration_days,
  add column list_price integer not null default 0;

-- 'duplicate' is a second payment for an app that was already paid for.
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'failed', 'refunded', 'duplicate'));

create index idx_orders_status on public.orders(status);
