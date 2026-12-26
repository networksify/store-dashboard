-- ============================================================================
-- Store Dashboard — optional sample data
-- Run AFTER supabase/schema.sql. Safe to re-run (fixed UUIDs + upserts).
-- Delivered + paid orders automatically create rows in public.sales via trigger.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Store
-- ----------------------------------------------------------------------------
insert into public.stores (
  id, name, slug, currency, timezone, address, phone, email, is_active
)
values (
  '11111111-1111-4111-8111-111111111111',
  'Demo Store',
  'demo-store',
  'USD',
  'UTC',
  '123 Market Street, Suite 4',
  '+1 555 0100',
  'hello@demostore.example',
  true
)
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  currency = excluded.currency,
  timezone = excluded.timezone,
  address = excluded.address,
  phone = excluded.phone,
  email = excluded.email,
  is_active = excluded.is_active,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- Profile (link to a real auth user after creating one:
-- update public.profiles set user_id = '<auth-user-uuid>'
-- where id = '22222222-2222-4222-8222-222222222222';)
-- ----------------------------------------------------------------------------
insert into public.profiles (
  id, user_id, store_id, full_name, email, role, is_active
)
values (
  '22222222-2222-4222-8222-222222222222',
  null,
  '11111111-1111-4111-8111-111111111111',
  'Demo Owner',
  'owner@demostore.example',
  'owner',
  true
)
on conflict (id) do update set
  store_id = excluded.store_id,
  full_name = excluded.full_name,
  email = excluded.email,
  role = excluded.role,
  is_active = excluded.is_active,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- Store settings
-- ----------------------------------------------------------------------------
insert into public.store_settings (
  store_id, currency, timezone, language, theme, low_stock_threshold,
  tax_rate, enable_notifications, receipt_footer
)
values (
  '11111111-1111-4111-8111-111111111111',
  'USD',
  'UTC',
  'en',
  'light',
  10,
  5.00,
  true,
  'Thank you for shopping with us!'
)
on conflict (store_id) do update set
  currency = excluded.currency,
  timezone = excluded.timezone,
  language = excluded.language,
  theme = excluded.theme,
  low_stock_threshold = excluded.low_stock_threshold,
  tax_rate = excluded.tax_rate,
  enable_notifications = excluded.enable_notifications,
  receipt_footer = excluded.receipt_footer,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- Products
-- ----------------------------------------------------------------------------
insert into public.products (
  id, store_id, name, sku, category, description, price, cost,
  stock, low_stock_threshold, is_active
)
values
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111111',
    'Arabic Coffee 250g', 'COF-250', 'Beverages',
    'Medium-roast Arabic coffee with cardamom.', 42.00, 24.00, 4, 15, true
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111111',
    'Fresh Milk 1L', 'MLK-1L', 'Dairy',
    'Fresh whole milk, chilled.', 18.00, 11.00, 6, 20, true
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111111',
    'Paper Cups (50 pcs)', 'CUP-50', 'Packaging',
    'Compostable paper cups for hot drinks.', 24.00, 13.00, 12, 50, true
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111111',
    'Medjool Dates 500g', 'DAT-500', 'Dry Goods',
    'Large soft Medjool dates.', 78.00, 46.00, 3, 10, true
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '11111111-1111-4111-8111-111111111111',
    'Green Tea 100g', 'TEA-100', 'Beverages',
    'Loose-leaf green tea.', 35.00, 19.00, 60, 15, true
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    '11111111-1111-4111-8111-111111111111',
    'Olive Oil 750ml', 'OIL-750', 'Pantry',
    'Cold-pressed extra virgin olive oil.', 78.00, 48.00, 40, 12, true
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    '11111111-1111-4111-8111-111111111111',
    'Sidr Honey 500g', 'HNY-500', 'Pantry',
    'Raw Sidr honey.', 89.00, 55.00, 22, 8, true
  ),
  (
    '33333333-3333-4333-8333-333333333308',
    '11111111-1111-4111-8111-111111111111',
    'Mixed Spices 200g', 'SPC-200', 'Spices',
    'House blend of warm baking spices.', 32.00, 17.00, 35, 10, true
  )
on conflict (id) do update set
  store_id = excluded.store_id,
  name = excluded.name,
  sku = excluded.sku,
  category = excluded.category,
  description = excluded.description,
  price = excluded.price,
  cost = excluded.cost,
  stock = excluded.stock,
  low_stock_threshold = excluded.low_stock_threshold,
  is_active = excluded.is_active,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- Orders (mix of statuses, dates spread across the last 90 days)
-- ----------------------------------------------------------------------------
insert into public.orders (
  id, store_id, order_number, customer_name, customer_email,
  status, payment_method, payment_status, channel,
  subtotal, tax, shipping, discount, total,
  placed_at, completed_at, cancelled_at
)
values
  (
    '55555555-5555-4555-8555-555555555501',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1048', 'Layla Hassan', 'layla@example.com',
    'pending', 'card', 'unpaid', 'online',
    162.00, 8.10, 10.00, 0.00, 180.10,
    now() - interval '2 hours', null, null
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1047', 'Omar Saleh', 'omar@example.com',
    'processing', 'wallet', 'paid', 'online',
    156.00, 7.80, 10.00, 0.00, 173.80,
    now() - interval '6 hours', null, null
  ),
  (
    '55555555-5555-4555-8555-555555555503',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1046', 'Sara Al-Ahmad', 'sara@example.com',
    'shipped', 'card', 'paid', 'phone',
    312.00, 15.60, 0.00, 0.00, 327.60,
    now() - interval '1 day', null, null
  ),
  (
    '55555555-5555-4555-8555-555555555504',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1045', 'Khalid Mansour', 'khalid@example.com',
    'delivered', 'cash', 'paid', 'in_store',
    89.00, 4.45, 0.00, 0.00, 93.45,
    now() - interval '2 days', now() - interval '2 days' + interval '1 hour', null
  ),
  (
    '55555555-5555-4555-8555-555555555505',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1044', 'Noura Abdullah', 'noura@example.com',
    'delivered', 'card', 'paid', 'online',
    175.00, 8.75, 10.00, 0.00, 193.75,
    now() - interval '3 days', now() - interval '2 days 20 hours', null
  ),
  (
    '55555555-5555-4555-8555-555555555506',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1043', 'Youssef Karim', 'youssef@example.com',
    'cancelled', 'cash', 'refunded', 'in_store',
    64.00, 3.20, 0.00, 0.00, 67.20,
    now() - interval '4 days', null, now() - interval '4 days' + interval '30 minutes'
  ),
  (
    '55555555-5555-4555-8555-555555555507',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1042', 'Mariam Ali', 'mariam@example.com',
    'delivered', 'wallet', 'paid', 'online',
    108.00, 5.40, 10.00, 0.00, 123.40,
    now() - interval '5 days', now() - interval '4 days 18 hours', null
  ),
  (
    '55555555-5555-4555-8555-555555555508',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1041', 'Tariq Zayed', 'tariq@example.com',
    'processing', 'card', 'unpaid', 'phone',
    72.00, 3.60, 10.00, 0.00, 85.60,
    now() - interval '6 days', null, null
  ),
  (
    '55555555-5555-4555-8555-555555555509',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1040', 'Huda Nasser', 'huda@example.com',
    'delivered', 'card', 'paid', 'online',
    215.00, 10.75, 0.00, 0.00, 225.75,
    now() - interval '12 days', now() - interval '11 days 20 hours', null
  ),
  (
    '55555555-5555-4555-8555-555555555510',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1039', 'Faisal Rahman', 'faisal@example.com',
    'delivered', 'cash', 'paid', 'in_store',
    188.00, 9.40, 0.00, 0.00, 197.40,
    now() - interval '18 days', now() - interval '18 days' + interval '25 minutes', null
  ),
  (
    '55555555-5555-4555-8555-555555555511',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1038', 'Reem Khalil', 'reem@example.com',
    'delivered', 'wallet', 'paid', 'online',
    226.00, 11.30, 0.00, 0.00, 237.30,
    now() - interval '25 days', now() - interval '24 days 20 hours', null
  ),
  (
    '55555555-5555-4555-8555-555555555512',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1037', 'Sami Haddad', 'sami@example.com',
    'delivered', 'card', 'paid', 'online',
    150.00, 7.50, 10.00, 0.00, 167.50,
    now() - interval '35 days', now() - interval '34 days 21 hours', null
  ),
  (
    '55555555-5555-4555-8555-555555555513',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1036', 'Dina Farouk', 'dina@example.com',
    'delivered', 'card', 'paid', 'online',
    220.00, 11.00, 0.00, 0.00, 231.00,
    now() - interval '50 days', now() - interval '49 days 20 hours', null
  ),
  (
    '55555555-5555-4555-8555-555555555514',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1035', 'Ahmad Zaki', 'ahmad@example.com',
    'delivered', 'wallet', 'paid', 'online',
    234.00, 11.70, 0.00, 0.00, 245.70,
    now() - interval '65 days', now() - interval '64 days 19 hours', null
  ),
  (
    '55555555-5555-4555-8555-555555555515',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1034', 'Lina Qasim', 'lina@example.com',
    'delivered', 'cash', 'paid', 'in_store',
    169.00, 8.45, 0.00, 0.00, 177.45,
    now() - interval '80 days', now() - interval '80 days' + interval '20 minutes', null
  ),
  (
    '55555555-5555-4555-8555-555555555516',
    '11111111-1111-4111-8111-111111111111',
    'ORD-1033', 'Karim Nabil', 'karim@example.com',
    'delivered', 'card', 'paid', 'online',
    162.00, 8.10, 0.00, 0.00, 170.10,
    now() - interval '88 days', now() - interval '87 days 20 hours', null
  )
on conflict (id) do update set
  store_id = excluded.store_id,
  order_number = excluded.order_number,
  customer_name = excluded.customer_name,
  customer_email = excluded.customer_email,
  status = excluded.status,
  payment_method = excluded.payment_method,
  payment_status = excluded.payment_status,
  channel = excluded.channel,
  subtotal = excluded.subtotal,
  tax = excluded.tax,
  shipping = excluded.shipping,
  discount = excluded.discount,
  total = excluded.total,
  placed_at = excluded.placed_at,
  completed_at = excluded.completed_at,
  cancelled_at = excluded.cancelled_at,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- Order items
-- ----------------------------------------------------------------------------
insert into public.order_items (
  id, order_id, product_id, product_name, sku, quantity, unit_price
)
values
  ('66666666-6666-4666-8666-666666666601', '55555555-5555-4555-8555-555555555501', '33333333-3333-4333-8333-333333333301', 'Arabic Coffee 250g', 'COF-250', 2, 42.00),
  ('66666666-6666-4666-8666-666666666602', '55555555-5555-4555-8555-555555555501', '33333333-3333-4333-8333-333333333304', 'Medjool Dates 500g', 'DAT-500', 1, 78.00),
  ('66666666-6666-4666-8666-666666666603', '55555555-5555-4555-8555-555555555502', '33333333-3333-4333-8333-333333333304', 'Medjool Dates 500g', 'DAT-500', 2, 78.00),
  ('66666666-6666-4666-8666-666666666604', '55555555-5555-4555-8555-555555555503', '33333333-3333-4333-8333-333333333306', 'Olive Oil 750ml', 'OIL-750', 4, 78.00),
  ('66666666-6666-4666-8666-666666666605', '55555555-5555-4555-8555-555555555504', '33333333-3333-4333-8333-333333333307', 'Sidr Honey 500g', 'HNY-500', 1, 89.00),
  ('66666666-6666-4666-8666-666666666606', '55555555-5555-4555-8555-555555555505', '33333333-3333-4333-8333-333333333305', 'Green Tea 100g', 'TEA-100', 5, 35.00),
  ('66666666-6666-4666-8666-666666666607', '55555555-5555-4555-8555-555555555506', '33333333-3333-4333-8333-333333333308', 'Mixed Spices 200g', 'SPC-200', 2, 32.00),
  ('66666666-6666-4666-8666-666666666608', '55555555-5555-4555-8555-555555555507', '33333333-3333-4333-8333-333333333302', 'Fresh Milk 1L', 'MLK-1L', 6, 18.00),
  ('66666666-6666-4666-8666-666666666609', '55555555-5555-4555-8555-555555555508', '33333333-3333-4333-8333-333333333303', 'Paper Cups (50 pcs)', 'CUP-50', 3, 24.00),
  ('66666666-6666-4666-8666-666666666610', '55555555-5555-4555-8555-555555555509', '33333333-3333-4333-8333-333333333301', 'Arabic Coffee 250g', 'COF-250', 3, 42.00),
  ('66666666-6666-4666-8666-666666666611', '55555555-5555-4555-8555-555555555509', '33333333-3333-4333-8333-333333333307', 'Sidr Honey 500g', 'HNY-500', 1, 89.00),
  ('66666666-6666-4666-8666-666666666612', '55555555-5555-4555-8555-555555555510', '33333333-3333-4333-8333-333333333306', 'Olive Oil 750ml', 'OIL-750', 2, 78.00),
  ('66666666-6666-4666-8666-666666666613', '55555555-5555-4555-8555-555555555510', '33333333-3333-4333-8333-333333333308', 'Mixed Spices 200g', 'SPC-200', 1, 32.00),
  ('66666666-6666-4666-8666-666666666614', '55555555-5555-4555-8555-555555555511', '33333333-3333-4333-8333-333333333304', 'Medjool Dates 500g', 'DAT-500', 2, 78.00),
  ('66666666-6666-4666-8666-666666666615', '55555555-5555-4555-8555-555555555511', '33333333-3333-4333-8333-333333333305', 'Green Tea 100g', 'TEA-100', 2, 35.00),
  ('66666666-6666-4666-8666-666666666616', '55555555-5555-4555-8555-555555555512', '33333333-3333-4333-8333-333333333303', 'Paper Cups (50 pcs)', 'CUP-50', 4, 24.00),
  ('66666666-6666-4666-8666-666666666617', '55555555-5555-4555-8555-555555555512', '33333333-3333-4333-8333-333333333302', 'Fresh Milk 1L', 'MLK-1L', 3, 18.00),
  ('66666666-6666-4666-8666-666666666618', '55555555-5555-4555-8555-555555555513', '33333333-3333-4333-8333-333333333307', 'Sidr Honey 500g', 'HNY-500', 2, 89.00),
  ('66666666-6666-4666-8666-666666666619', '55555555-5555-4555-8555-555555555513', '33333333-3333-4333-8333-333333333301', 'Arabic Coffee 250g', 'COF-250', 1, 42.00),
  ('66666666-6666-4666-8666-666666666620', '55555555-5555-4555-8555-555555555514', '33333333-3333-4333-8333-333333333306', 'Olive Oil 750ml', 'OIL-750', 3, 78.00),
  ('66666666-6666-4666-8666-666666666621', '55555555-5555-4555-8555-555555555515', '33333333-3333-4333-8333-333333333305', 'Green Tea 100g', 'TEA-100', 3, 35.00),
  ('66666666-6666-4666-8666-666666666622', '55555555-5555-4555-8555-555555555515', '33333333-3333-4333-8333-333333333308', 'Mixed Spices 200g', 'SPC-200', 2, 32.00),
  ('66666666-6666-4666-8666-666666666623', '55555555-5555-4555-8555-555555555516', '33333333-3333-4333-8333-333333333304', 'Medjool Dates 500g', 'DAT-500', 1, 78.00),
  ('66666666-6666-4666-8666-666666666624', '55555555-5555-4555-8555-555555555516', '33333333-3333-4333-8333-333333333301', 'Arabic Coffee 250g', 'COF-250', 2, 42.00)
on conflict (id) do update set
  order_id = excluded.order_id,
  product_id = excluded.product_id,
  product_name = excluded.product_name,
  sku = excluded.sku,
  quantity = excluded.quantity,
  unit_price = excluded.unit_price,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- Employees
-- ----------------------------------------------------------------------------
insert into public.employees (
  id, store_id, full_name, email, phone, role, department, hire_date, salary, is_active
)
values
  ('44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111111', 'Amina Yusuf', 'amina@demostore.example', '+1 555 0101', 'manager', 'Operations', current_date - interval '420 days', 4200.00, true),
  ('44444444-4444-4444-8444-444444444402', '11111111-1111-4111-8111-111111111111', 'Daniel Brooks', 'daniel@demostore.example', '+1 555 0102', 'cashier', 'Front of House', current_date - interval '210 days', 2600.00, true),
  ('44444444-4444-4444-8444-444444444403', '11111111-1111-4111-8111-111111111111', 'Farah Idris', 'farah@demostore.example', '+1 555 0103', 'stock_keeper', 'Warehouse', current_date - interval '160 days', 2800.00, true),
  ('44444444-4444-4444-8444-444444444404', '11111111-1111-4111-8111-111111111111', 'Marco Rossi', 'marco@demostore.example', '+1 555 0104', 'sales_associate', 'Sales', current_date - interval '95 days', 2400.00, true),
  ('44444444-4444-4444-8444-444444444405', '11111111-1111-4111-8111-111111111111', 'Nadia Karim', 'nadia@demostore.example', '+1 555 0105', 'accountant', 'Finance', current_date - interval '300 days', 3500.00, false)
on conflict (id) do update set
  store_id = excluded.store_id,
  full_name = excluded.full_name,
  email = excluded.email,
  phone = excluded.phone,
  role = excluded.role,
  department = excluded.department,
  hire_date = excluded.hire_date,
  salary = excluded.salary,
  is_active = excluded.is_active,
  updated_at = now();

-- ----------------------------------------------------------------------------
-- Notifications
-- ----------------------------------------------------------------------------
insert into public.notifications (
  id, store_id, user_id, title, body, type, is_read, metadata, created_at
)
values
  (
    '77777777-7777-4777-8777-777777777701',
    '11111111-1111-4111-8111-111111111111',
    null,
    'New order received',
    'Order #ORD-1048 was placed by Layla Hassan.',
    'order',
    false,
    '{"order_number":"ORD-1048"}'::jsonb,
    now() - interval '4 minutes'
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    '11111111-1111-4111-8111-111111111111',
    null,
    'Low stock warning',
    'Arabic Coffee 250g is down to 4 units.',
    'stock',
    false,
    '{"sku":"COF-250"}'::jsonb,
    now() - interval '18 minutes'
  ),
  (
    '77777777-7777-4777-8777-777777777703',
    '11111111-1111-4111-8111-111111111111',
    null,
    'Daily payout settled',
    '$4,820.00 was sent to your bank account.',
    'payout',
    true,
    '{"amount":4820}'::jsonb,
    now() - interval '65 minutes'
  ),
  (
    '77777777-7777-4777-8777-777777777704',
    '11111111-1111-4111-8111-111111111111',
    null,
    'New 5-star review',
    'A customer loved the Medjool Dates.',
    'review',
    true,
    '{"sku":"DAT-500","rating":5}'::jsonb,
    now() - interval '140 minutes'
  )
on conflict (id) do update set
  store_id = excluded.store_id,
  user_id = excluded.user_id,
  title = excluded.title,
  body = excluded.body,
  type = excluded.type,
  is_read = excluded.is_read,
  metadata = excluded.metadata,
  created_at = excluded.created_at,
  updated_at = now();

commit;

-- Optional sanity check after seeding:
-- select count(*) as orders from public.orders;
-- select count(*) as completed_sales, sum(total_amount) as revenue from public.sales;
