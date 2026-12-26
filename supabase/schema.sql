-- ============================================================================
-- Store Dashboard — complete Supabase schema
-- Copy/paste this entire file into the Supabase SQL Editor and run it once.
-- Safe to re-run: tables/indexes use IF NOT EXISTS and policies/triggers are
-- dropped and recreated.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Shared updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------------------

-- Stores / tenants
create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  currency text not null default 'USD',
  timezone text not null default 'UTC',
  address text,
  phone text,
  email text,
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Users / staff profiles linked to Supabase Auth
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  store_id uuid references public.stores(id) on delete set null,
  full_name text not null,
  email text,
  avatar_url text,
  role text not null default 'staff'
    check (role in ('owner', 'admin', 'manager', 'staff', 'viewer')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Products / inventory
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  sku text not null,
  category text,
  description text,
  price numeric(12, 2) not null default 0 check (price >= 0),
  cost numeric(12, 2) not null default 0 check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, sku)
);

-- Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_number text not null,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null default 'card'
    check (payment_method in ('card', 'cash', 'wallet')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'refunded')),
  channel text not null default 'online'
    check (channel in ('online', 'in_store', 'phone')),
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  tax numeric(12, 2) not null default 0 check (tax >= 0),
  shipping numeric(12, 2) not null default 0 check (shipping >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  total numeric(12, 2) not null default 0 check (total >= 0),
  notes text,
  placed_at timestamptz not null default now(),
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, order_number)
);

-- Line items belonging to an order
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  sku text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Reporting table: one completed-sale row per delivered + paid order.
-- Automatically kept in sync from public.orders by trigger below.
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null unique references public.orders(id) on delete cascade,
  order_number text not null,
  customer_name text,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  tax numeric(12, 2) not null default 0 check (tax >= 0),
  shipping numeric(12, 2) not null default 0 check (shipping >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  payment_method text not null
    check (payment_method in ('card', 'cash', 'wallet')),
  channel text not null
    check (channel in ('online', 'in_store', 'phone')),
  sale_date timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Employees / team directory
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  role text not null default 'other'
    check (role in ('manager', 'cashier', 'stock_keeper', 'sales_associate', 'accountant', 'other')),
  department text,
  hire_date date not null default current_date,
  salary numeric(12, 2) check (salary is null or salary >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, email)
);

-- Dashboard notifications (user_id null = store-wide notification)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  body text,
  type text not null default 'system'
    check (type in ('order', 'stock', 'payout', 'review', 'system', 'other')),
  is_read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One settings row per store
create table if not exists public.store_settings (
  store_id uuid primary key references public.stores(id) on delete cascade,
  currency text not null default 'USD',
  timezone text not null default 'UTC',
  language text not null default 'en' check (language in ('en', 'ar', 'tr')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  low_stock_threshold integer not null default 10 check (low_stock_threshold >= 0),
  tax_rate numeric(5, 2) not null default 0 check (tax_rate >= 0),
  enable_notifications boolean not null default true,
  receipt_footer text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------------------
create index if not exists profiles_store_id_idx on public.profiles (store_id);
create index if not exists profiles_store_role_idx on public.profiles (store_id, role);

create index if not exists products_store_id_idx on public.products (store_id);
create index if not exists products_store_category_idx on public.products (store_id, category);
create index if not exists products_store_stock_idx on public.products (store_id, stock);

create index if not exists orders_store_id_idx on public.orders (store_id);
create index if not exists orders_store_status_idx on public.orders (store_id, status);
create index if not exists orders_store_placed_at_idx on public.orders (store_id, placed_at desc);
create index if not exists orders_store_customer_idx on public.orders (store_id, customer_name);

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);

create index if not exists sales_store_id_idx on public.sales (store_id);
create index if not exists sales_store_sale_date_idx on public.sales (store_id, sale_date desc);
create index if not exists sales_store_channel_idx on public.sales (store_id, channel);
create index if not exists sales_store_payment_idx on public.sales (store_id, payment_method);

create index if not exists employees_store_id_idx on public.employees (store_id);
create index if not exists employees_store_role_idx on public.employees (store_id, role);
create index if not exists employees_store_active_idx on public.employees (store_id, is_active);

create index if not exists notifications_store_created_idx on public.notifications (store_id, created_at desc);
create index if not exists notifications_user_read_idx on public.notifications (user_id, is_read);
create index if not exists notifications_store_unread_idx
  on public.notifications (store_id, created_at desc)
  where is_read = false;

-- ----------------------------------------------------------------------------
-- updated_at triggers
-- ----------------------------------------------------------------------------
drop trigger if exists set_updated_at on public.stores;
create trigger set_updated_at before update on public.stores
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.profiles;
create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.products;
create trigger set_updated_at before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.orders;
create trigger set_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.order_items;
create trigger set_updated_at before update on public.order_items
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.sales;
create trigger set_updated_at before update on public.sales
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.employees;
create trigger set_updated_at before update on public.employees
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.notifications;
create trigger set_updated_at before update on public.notifications
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at on public.store_settings;
create trigger set_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Orders → Sales synchronisation
-- A sale record exists only when an order is delivered AND paid.
-- ----------------------------------------------------------------------------
create or replace function public.sync_sale_from_order()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'delivered' and new.payment_status = 'paid' then
    insert into public.sales (
      store_id,
      order_id,
      order_number,
      customer_name,
      subtotal,
      tax,
      shipping,
      discount,
      total_amount,
      payment_method,
      channel,
      sale_date
    )
    values (
      new.store_id,
      new.id,
      new.order_number,
      new.customer_name,
      new.subtotal,
      new.tax,
      new.shipping,
      new.discount,
      new.total,
      new.payment_method,
      new.channel,
      coalesce(new.completed_at, new.placed_at, now())
    )
    on conflict (order_id) do update set
      store_id = excluded.store_id,
      order_number = excluded.order_number,
      customer_name = excluded.customer_name,
      subtotal = excluded.subtotal,
      tax = excluded.tax,
      shipping = excluded.shipping,
      discount = excluded.discount,
      total_amount = excluded.total_amount,
      payment_method = excluded.payment_method,
      channel = excluded.channel,
      sale_date = excluded.sale_date,
      updated_at = now();
  else
    delete from public.sales where order_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists sync_sale_from_order on public.orders;
create trigger sync_sale_from_order
  after insert or update of
    status,
    payment_status,
    subtotal,
    tax,
    shipping,
    discount,
    total,
    payment_method,
    channel,
    completed_at,
    placed_at,
    customer_name,
    order_number
  on public.orders
  for each row execute function public.sync_sale_from_order();

-- ----------------------------------------------------------------------------
-- RLS helper functions
-- ----------------------------------------------------------------------------
create or replace function public.current_store_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.store_id
  from public.profiles p
  where p.user_id = auth.uid()
    and p.is_active = true
    and p.store_id is not null
  order by p.created_at asc
  limit 1;
$$;

create or replace function public.is_store_member(target_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.store_id = target_store_id
      and p.is_active = true
  );
$$;

create or replace function public.can_manage_store(target_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.user_id = auth.uid()
      and p.store_id = target_store_id
      and p.is_active = true
      and p.role in ('owner', 'admin', 'manager')
  );
$$;

create or replace function public.can_access_order(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.orders o
    where o.id = target_order_id
      and public.is_store_member(o.store_id)
  );
$$;

revoke all on function public.current_store_id() from public;
revoke all on function public.is_store_member(uuid) from public;
revoke all on function public.can_manage_store(uuid) from public;
revoke all on function public.can_access_order(uuid) from public;

grant execute on function public.current_store_id() to authenticated;
grant execute on function public.is_store_member(uuid) to authenticated;
grant execute on function public.can_manage_store(uuid) to authenticated;
grant execute on function public.can_access_order(uuid) to authenticated;

-- Prevent non-managers from escalating their own role through profile updates.
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.can_manage_store(old.store_id) then
    raise exception 'Only store managers can change profile roles';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role_change on public.profiles;
create trigger guard_profile_role_change
  before update of role on public.profiles
  for each row execute function public.guard_profile_role_change();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.stores enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.sales enable row level security;
alter table public.employees enable row level security;
alter table public.notifications enable row level security;
alter table public.store_settings enable row level security;

-- stores
drop policy if exists stores_select_members on public.stores;
create policy stores_select_members on public.stores
  for select to authenticated
  using (public.is_store_member(id));

drop policy if exists stores_insert_authenticated on public.stores;
create policy stores_insert_authenticated on public.stores
  for insert to authenticated
  with check (auth.uid() is not null);

drop policy if exists stores_update_managers on public.stores;
create policy stores_update_managers on public.stores
  for update to authenticated
  using (public.can_manage_store(id))
  with check (public.can_manage_store(id));

drop policy if exists stores_delete_managers on public.stores;
create policy stores_delete_managers on public.stores
  for delete to authenticated
  using (public.can_manage_store(id));

-- profiles
drop policy if exists profiles_select_members on public.profiles;
create policy profiles_select_members on public.profiles
  for select to authenticated
  using (
    user_id = auth.uid()
    or (store_id is not null and public.is_store_member(store_id))
  );

drop policy if exists profiles_insert_own_or_managers on public.profiles;
create policy profiles_insert_own_or_managers on public.profiles
  for insert to authenticated
  with check (
    user_id = auth.uid()
    or (store_id is not null and public.can_manage_store(store_id))
  );

drop policy if exists profiles_update_own_or_managers on public.profiles;
create policy profiles_update_own_or_managers on public.profiles
  for update to authenticated
  using (
    user_id = auth.uid()
    or (store_id is not null and public.can_manage_store(store_id))
  )
  with check (
    user_id = auth.uid()
    or (store_id is not null and public.can_manage_store(store_id))
  );

drop policy if exists profiles_delete_own_or_managers on public.profiles;
create policy profiles_delete_own_or_managers on public.profiles
  for delete to authenticated
  using (
    user_id = auth.uid()
    or (store_id is not null and public.can_manage_store(store_id))
  );

-- products
drop policy if exists products_select_members on public.products;
create policy products_select_members on public.products
  for select to authenticated
  using (public.is_store_member(store_id));

drop policy if exists products_insert_managers on public.products;
create policy products_insert_managers on public.products
  for insert to authenticated
  with check (public.can_manage_store(store_id));

drop policy if exists products_update_managers on public.products;
create policy products_update_managers on public.products
  for update to authenticated
  using (public.can_manage_store(store_id))
  with check (public.can_manage_store(store_id));

drop policy if exists products_delete_managers on public.products;
create policy products_delete_managers on public.products
  for delete to authenticated
  using (public.can_manage_store(store_id));

-- orders (staff can create/update; managers can delete)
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

drop policy if exists orders_delete_managers on public.orders;
create policy orders_delete_managers on public.orders
  for delete to authenticated
  using (public.can_manage_store(store_id));

-- order_items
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

drop policy if exists order_items_delete_members on public.order_items;
create policy order_items_delete_members on public.order_items
  for delete to authenticated
  using (public.can_access_order(order_id));

-- sales (trigger writes as definer; managers may adjust manually)
drop policy if exists sales_select_members on public.sales;
create policy sales_select_members on public.sales
  for select to authenticated
  using (public.is_store_member(store_id));

drop policy if exists sales_insert_managers on public.sales;
create policy sales_insert_managers on public.sales
  for insert to authenticated
  with check (public.can_manage_store(store_id));

drop policy if exists sales_update_managers on public.sales;
create policy sales_update_managers on public.sales
  for update to authenticated
  using (public.can_manage_store(store_id))
  with check (public.can_manage_store(store_id));

drop policy if exists sales_delete_managers on public.sales;
create policy sales_delete_managers on public.sales
  for delete to authenticated
  using (public.can_manage_store(store_id));

-- employees
drop policy if exists employees_select_members on public.employees;
create policy employees_select_members on public.employees
  for select to authenticated
  using (public.is_store_member(store_id));

drop policy if exists employees_insert_managers on public.employees;
create policy employees_insert_managers on public.employees
  for insert to authenticated
  with check (public.can_manage_store(store_id));

drop policy if exists employees_update_managers on public.employees;
create policy employees_update_managers on public.employees
  for update to authenticated
  using (public.can_manage_store(store_id))
  with check (public.can_manage_store(store_id));

drop policy if exists employees_delete_managers on public.employees;
create policy employees_delete_managers on public.employees
  for delete to authenticated
  using (public.can_manage_store(store_id));

-- notifications
drop policy if exists notifications_select_own_or_broadcast on public.notifications;
create policy notifications_select_own_or_broadcast on public.notifications
  for select to authenticated
  using (
    public.is_store_member(store_id)
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists notifications_insert_managers on public.notifications;
create policy notifications_insert_managers on public.notifications
  for insert to authenticated
  with check (public.can_manage_store(store_id));

drop policy if exists notifications_update_recipient_or_managers on public.notifications;
create policy notifications_update_recipient_or_managers on public.notifications
  for update to authenticated
  using (
    public.is_store_member(store_id)
    and (user_id is null or user_id = auth.uid())
  )
  with check (
    public.is_store_member(store_id)
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists notifications_delete_managers on public.notifications;
create policy notifications_delete_managers on public.notifications
  for delete to authenticated
  using (public.can_manage_store(store_id));

-- store_settings
drop policy if exists store_settings_select_members on public.store_settings;
create policy store_settings_select_members on public.store_settings
  for select to authenticated
  using (public.is_store_member(store_id));

drop policy if exists store_settings_insert_managers on public.store_settings;
create policy store_settings_insert_managers on public.store_settings
  for insert to authenticated
  with check (public.can_manage_store(store_id));

drop policy if exists store_settings_update_managers on public.store_settings;
create policy store_settings_update_managers on public.store_settings
  for update to authenticated
  using (public.can_manage_store(store_id))
  with check (public.can_manage_store(store_id));

drop policy if exists store_settings_delete_managers on public.store_settings;
create policy store_settings_delete_managers on public.store_settings
  for delete to authenticated
  using (public.can_manage_store(store_id));

-- ----------------------------------------------------------------------------
-- Table privileges
-- RLS filters rows, but roles still need explicit table grants.
-- ----------------------------------------------------------------------------
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
