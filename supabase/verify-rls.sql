-- Run this in the Supabase SQL Editor once auth is ready.
-- 1) Inspect the current policies on the Orders/Sales/profiles tables.
select schemaname, tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('orders', 'order_items', 'sales', 'profiles')
order by tablename, policyname;

-- 2) Inspect profile links (profiles.user_id must point to auth.users.id).
select p.id, p.user_id, p.store_id, p.role, p.is_active, u.email
from public.profiles p
left join auth.users u on u.id = p.user_id;

-- Link the seeded Demo Owner profile to your Auth user.
-- Replace owner@example.com with the email you sign in with.
update public.profiles p
set user_id = u.id,
    is_active = true,
    email = coalesce(p.email, u.email)
from auth.users u
where u.email = 'owner@example.com'
  and p.id = '22222222-2222-4222-8222-222222222222'
  and p.user_id is null;

-- Optional: if the Auth user has no profile yet, create one for the demo store.
insert into public.profiles (user_id, store_id, full_name, role, email)
select u.id,
       '11111111-1111-4111-8111-111111111111',
       coalesce(nullif(u.raw_user_meta_data->>'full_name', ''), 'Store Owner'),
       'owner',
       u.email
from auth.users u
where u.email = 'owner@example.com'
  and not exists (
    select 1 from public.profiles p where p.user_id = u.id
  );

-- 3) Re-assert the member policies for Orders and Sales (matches schema.sql).
drop policy if exists orders_select_members on public.orders;
create policy orders_select_members on public.orders
  for select to authenticated
  using (public.is_store_member(store_id));

drop policy if exists orders_insert_members on public.orders;
create policy orders_insert_members on public.orders
  for insert to authenticated
  with check (public.is_store_member(store_id));

drop policy if exists orders_update_members on public.orders;
create policy orders_update_members on public.orders
  for update to authenticated
  using (public.is_store_member(store_id))
  with check (public.is_store_member(store_id));

drop policy if exists order_items_select_members on public.order_items;
create policy order_items_select_members on public.order_items
  for select to authenticated
  using (public.can_access_order(order_id));

drop policy if exists order_items_insert_members on public.order_items;
create policy order_items_insert_members on public.order_items
  for insert to authenticated
  with check (public.can_access_order(order_id));

drop policy if exists order_items_update_members on public.order_items;
create policy order_items_update_members on public.order_items
  for update to authenticated
  using (public.can_access_order(order_id))
  with check (public.can_access_order(order_id));

drop policy if exists sales_select_members on public.sales;
create policy sales_select_members on public.sales
  for select to authenticated
  using (public.is_store_member(store_id));

drop policy if exists profiles_select_members on public.profiles;
create policy profiles_select_members on public.profiles
  for select to authenticated
  using (
    user_id = auth.uid()
    or (store_id is not null and public.is_store_member(store_id))
  );

-- 4) Ensure table grants exist. RLS filters rows, but Postgres still needs
-- these grants or authenticated/service_role receives "permission denied".
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
