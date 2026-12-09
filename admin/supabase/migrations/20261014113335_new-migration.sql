-- ==============================================================================
-- MULTANI RESTAURANT POS SCHEMA (Supabase PostgreSQL)
-- Complete schema: Categories, Cuisine Styles, Products, Inventories, Ingredients,
-- Recipes, Employees, Shifts, Suppliers, Orders, Order Items, Settings
-- Follows supabase-postgres-best-practices:
--   - Identity primary keys
--   - timestamptz default now()
--   - Foreign key indexes
--   - Row Level Security (RLS) enabled
-- ==============================================================================

-- 1. CATEGORIES TABLE
create table if not exists public.categories (
    id bigint generated always as identity primary key,
    name text not null,
    station text default 'Kitchen',
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 2. CUISINE STYLES TABLE
create table if not exists public.cuisine_styles (
    id bigint generated always as identity primary key,
    name text not null unique,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 3. PRODUCTS TABLE
create table if not exists public.products (
    id bigint generated always as identity primary key,
    name text not null,
    sku text unique,
    price numeric(10, 2) not null default 0,
    units_sold integer not null default 0,
    is_available boolean not null default true,
    category_id bigint references public.categories(id) on delete set null,
    cuisine_style_id bigint references public.cuisine_styles(id) on delete set null,
    description text,
    image_url text,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 4. INVENTORIES TABLE
create table if not exists public.inventories (
    id bigint generated always as identity primary key,
    product_id bigint references public.products(id) on delete cascade,
    quantity_in_stock numeric(10, 2) not null default 0,
    reorder_level numeric(10, 2) not null default 10,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 5. RAW INGREDIENTS TABLE
create table if not exists public.ingredients (
    id bigint generated always as identity primary key,
    name text not null,
    unit text not null default 'kg',
    cost_per_unit numeric(10, 2) not null default 0,
    quantity_in_stock numeric(10, 2) not null default 0,
    reorder_level numeric(10, 2) not null default 5,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 6. RECIPES TABLE (Ingredients mapping)
create table if not exists public.recipes (
    id bigint generated always as identity primary key,
    product_id bigint references public.products(id) on delete cascade not null,
    raw_ingredient_id bigint references public.inventories(id) on delete cascade not null,
    quantity_used numeric(10, 4) not null default 1,
    unit text not null default 'portion',
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 7. EMPLOYEES TABLE
create table if not exists public.employees (
    id bigint generated always as identity primary key,
    employee_code text unique,
    name text not null,
    email text,
    phone text,
    role text not null default 'Staff',
    department text,
    shift_timing text,
    hourly_rate numeric(10, 2) not null default 0,
    status text not null default 'active',
    password text,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 8. EMPLOYEE SHIFTS TABLE (Labor vs Sales run-rate)
create table if not exists public.employee_shifts (
    id bigint generated always as identity primary key,
    employee_id bigint references public.employees(id) on delete cascade not null,
    clock_in timestamptz default now() not null,
    clock_out timestamptz,
    total_hours numeric(6, 2) default 0,
    status text not null default 'active',
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 9. SUPPLIERS TABLE
create table if not exists public.suppliers (
    id bigint generated always as identity primary key,
    company_name text not null,
    contact_person text,
    phone text,
    email text,
    address text,
    category text,
    status text not null default 'active',
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 10. ORDERS TABLE
create table if not exists public.orders (
    id bigint generated always as identity primary key,
    order_number text not null unique,
    table_number text,
    customer_name text,
    customer_phone text,
    customer_email text,
    delivery_address text,
    notes text,
    subtotal numeric(10, 2) not null default 0,
    tax numeric(10, 2) not null default 0,
    discount numeric(10, 2) not null default 0,
    delivery_fee numeric(10, 2) not null default 0,
    grand_total numeric(10, 2) not null default 0,
    payment_method text not null default 'Cash',
    status text not null default 'Pending',
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 11. ORDER ITEMS TABLE
create table if not exists public.order_items (
    id bigint generated always as identity primary key,
    order_id bigint references public.orders(id) on delete cascade not null,
    product_id bigint references public.products(id) on delete cascade not null,
    quantity integer not null default 1,
    unit_price numeric(10, 2) not null default 0,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 12. KITCHEN SETTINGS & THROTTLING TABLE
create table if not exists public.kitchen_settings (
    id bigint generated always as identity primary key,
    is_throttled boolean not null default false,
    max_active_orders integer not null default 15,
    auto_86_enabled boolean not null default true,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- 13. PRICING RULES TABLE
create table if not exists public.pricing_rules (
    id bigint generated always as identity primary key,
    rule_name text not null,
    multiplier numeric(4, 2) not null default 1.0,
    is_active boolean not null default false,
    created_at timestamptz default now() not null,
    updated_at timestamptz default now() not null
);

-- ==============================================================================
-- INDEXES ON FOREIGN KEYS (Critical for Query Performance)
-- ==============================================================================
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_cuisine_style on public.products(cuisine_style_id);
create index if not exists idx_inventories_product on public.inventories(product_id);
create index if not exists idx_recipes_product on public.recipes(product_id);
create index if not exists idx_recipes_ingredient on public.recipes(raw_ingredient_id);
create index if not exists idx_employee_shifts_employee on public.employee_shifts(employee_id);
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_product on public.order_items(product_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
alter table public.categories enable row level security;
alter table public.cuisine_styles enable row level security;
alter table public.products enable row level security;
alter table public.inventories enable row level security;
alter table public.ingredients enable row level security;
alter table public.recipes enable row level security;
alter table public.employees enable row level security;
alter table public.employee_shifts enable row level security;
alter table public.suppliers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.kitchen_settings enable row level security;
alter table public.pricing_rules enable row level security;

-- Allow read & write access for authenticated & anonymous users in POS demo
drop policy if exists "Allow all on categories" on public.categories;
create policy "Allow all on categories" on public.categories for all using (true) with check (true);

drop policy if exists "Allow all on cuisine_styles" on public.cuisine_styles;
create policy "Allow all on cuisine_styles" on public.cuisine_styles for all using (true) with check (true);

drop policy if exists "Allow all on products" on public.products;
create policy "Allow all on products" on public.products for all using (true) with check (true);

drop policy if exists "Allow all on inventories" on public.inventories;
create policy "Allow all on inventories" on public.inventories for all using (true) with check (true);

drop policy if exists "Allow all on ingredients" on public.ingredients;
create policy "Allow all on ingredients" on public.ingredients for all using (true) with check (true);

drop policy if exists "Allow all on recipes" on public.recipes;
create policy "Allow all on recipes" on public.recipes for all using (true) with check (true);

drop policy if exists "Allow all on employees" on public.employees;
create policy "Allow all on employees" on public.employees for all using (true) with check (true);

drop policy if exists "Allow all on employee_shifts" on public.employee_shifts;
create policy "Allow all on employee_shifts" on public.employee_shifts for all using (true) with check (true);

drop policy if exists "Allow all on suppliers" on public.suppliers;
create policy "Allow all on suppliers" on public.suppliers for all using (true) with check (true);

drop policy if exists "Allow all on orders" on public.orders;
create policy "Allow all on orders" on public.orders for all using (true) with check (true);

drop policy if exists "Allow all on order_items" on public.order_items;
create policy "Allow all on order_items" on public.order_items for all using (true) with check (true);

drop policy if exists "Allow all on kitchen_settings" on public.kitchen_settings;
create policy "Allow all on kitchen_settings" on public.kitchen_settings for all using (true) with check (true);

drop policy if exists "Allow all on pricing_rules" on public.pricing_rules;
create policy "Allow all on pricing_rules" on public.pricing_rules for all using (true) with check (true);

-- ==============================================================================
-- INITIAL SEED DATA
-- ==============================================================================
insert into public.categories (name, station)
select v.name, v.station
from (values
    ('Main Course', 'Grill & Curry Station'),
    ('Fast Food', 'Burger & Fryer Station'),
    ('Italian & Pizza', 'Pizza Oven'),
    ('Beverages', 'Bar & Counter'),
    ('Desserts', 'Pastry Counter')
) as v(name, station)
where not exists (select 1 from public.categories c where c.name = v.name);

insert into public.cuisine_styles (name) values
('Traditional Pakistani'),
('Continental & Fast Food'),
('Italian Artisan'),
('Beverages & Mocktails')
on conflict (name) do nothing;

insert into public.kitchen_settings (is_throttled, max_active_orders, auto_86_enabled)
select false, 15, true
where not exists (select 1 from public.kitchen_settings);
