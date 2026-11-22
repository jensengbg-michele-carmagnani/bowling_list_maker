-- The app reaches the database only from the server, with the secret key.
-- Browser roles (anon, authenticated) must have no direct access.

alter table public.products
add column if not exists price double precision not null default 0;

drop policy if exists products_authenticated_read on public.products;
drop policy if exists products_authenticated_write on public.products;
drop policy if exists orders_authenticated_read on public.orders;
drop policy if exists orders_authenticated_write on public.orders;
drop policy if exists order_items_authenticated_read on public.order_items;
drop policy if exists order_items_authenticated_write on public.order_items;
drop policy if exists settings_authenticated_read on public.settings;
drop policy if exists settings_authenticated_write on public.settings;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function public.reset_identity_sequences() to service_role;
grant execute on function public.set_updated_at() to service_role;

alter function public.set_updated_at() set search_path = '';

create index if not exists idx_items_product_id on public.order_items (product_id);
