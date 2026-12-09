-- ==============================================================================
-- SUPABASE FIX: System Activity Logs, Attendances & Realtime Publication
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/tbffdwtafgurqfcxrkup/sql
-- ==============================================================================

-- 1. Ensure public.attendances table has all required columns
CREATE TABLE IF NOT EXISTS public.attendances (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT,
    schedule_id BIGINT,
    shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
    clock_in TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    clock_out TIMESTAMPTZ,
    total_hours_worked NUMERIC(6, 2) DEFAULT 0.00,
    overtime_hours NUMERIC(6, 2) DEFAULT 0.00,
    undertime_hours NUMERIC(6, 2) DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    is_late BOOLEAN DEFAULT FALSE,
    late_minutes INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Safely add missing columns to existing attendances table if it already exists
DO $$
BEGIN
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS shift_date DATE DEFAULT CURRENT_DATE;
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS clock_in TIMESTAMPTZ DEFAULT NOW();
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS clock_out TIMESTAMPTZ;
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'active';
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS is_late BOOLEAN DEFAULT FALSE;
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS late_minutes INTEGER DEFAULT 0;
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS total_hours_worked NUMERIC(6, 2) DEFAULT 0.00;
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS overtime_hours NUMERIC(6, 2) DEFAULT 0.00;
    ALTER TABLE public.attendances ADD COLUMN IF NOT EXISTS undertime_hours NUMERIC(6, 2) DEFAULT 0.00;
END $$;

-- 2. Create public.system_activity_logs table (resolves 404 error)
CREATE TABLE IF NOT EXISTS public.system_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    terminal_badge VARCHAR(30) NOT NULL,
    page_name VARCHAR(100) NOT NULL,
    action TEXT NOT NULL,
    actor VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'admin',
    route VARCHAR(150),
    severity VARCHAR(20) DEFAULT 'info',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.system_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_category ON public.system_activity_logs(category);

-- 3. Seed initial activity logs if table is empty
INSERT INTO public.system_activity_logs (terminal_badge, page_name, action, actor, category, route, created_at)
SELECT 'POS', 'Orders', 'Verified & confirmed customer Dine-in order #ORD-1049 (Rs. 3,450)', 'Cashier Terminal #01', 'pos', '/pos/terminal', NOW() - INTERVAL '3 minutes'
WHERE NOT EXISTS (SELECT 1 FROM public.system_activity_logs WHERE action LIKE '%#ORD-1049%');

INSERT INTO public.system_activity_logs (terminal_badge, page_name, action, actor, category, route, created_at)
SELECT 'POS', 'POS Terminal', 'Audited live register #01 opening float & terminal cashier session', 'Cashier Terminal #01', 'pos', '/pos/terminal', NOW() - INTERVAL '12 minutes'
WHERE NOT EXISTS (SELECT 1 FROM public.system_activity_logs WHERE action LIKE '%register #01%');

INSERT INTO public.system_activity_logs (terminal_badge, page_name, action, actor, category, route, created_at)
SELECT 'KITCHEN', 'Kitchen Terminal', 'Monitored active kitchen prep queue for ''Special Chicken Karahi'' & ''Beef Biryani''', 'Kitchen Display (KDS)', 'kitchen', '/kitchen/kds', NOW() - INTERVAL '24 minutes'
WHERE NOT EXISTS (SELECT 1 FROM public.system_activity_logs WHERE action LIKE '%kitchen prep queue%');

INSERT INTO public.system_activity_logs (terminal_badge, page_name, action, actor, category, route, created_at)
SELECT 'ADMIN', 'Product Management', 'Menu pricing & recipe specifications updated for digital menus', 'Admin Administrator', 'admin', '/product-listing', NOW() - INTERVAL '2 weeks'
WHERE NOT EXISTS (SELECT 1 FROM public.system_activity_logs WHERE action LIKE '%recipe specifications updated%');

INSERT INTO public.system_activity_logs (terminal_badge, page_name, action, actor, category, route, created_at)
SELECT 'DELIVERY', 'Fleet & Delivery', 'Rider Ali assigned & dispatched delivery order #ORD-1045 to Gulberg', 'Delivery Fleet Terminal', 'delivery', '/delivery/terminal', NOW() - INTERVAL '45 minutes'
WHERE NOT EXISTS (SELECT 1 FROM public.system_activity_logs WHERE action LIKE '%#ORD-1045%');

-- 4. Enable RLS and permissions
ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_activity_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'attendances' AND policyname = 'Public access to attendances') THEN
        CREATE POLICY "Public access to attendances" ON public.attendances FOR ALL USING (true) WITH CHECK (true);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'system_activity_logs' AND policyname = 'Public access to system_activity_logs') THEN
        CREATE POLICY "Public access to system_activity_logs" ON public.system_activity_logs FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;

GRANT ALL ON TABLE public.attendances TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.system_activity_logs TO anon, authenticated, service_role;

-- 5. Enable Realtime Publications
ALTER TABLE IF EXISTS public.attendances REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.system_activity_logs REPLICA IDENTITY FULL;

-- 6. Ensure public.notifications table exists and has is_read, status, type, message, station
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL DEFAULT 'SYSTEM_ALERT',
    title TEXT,
    message TEXT NOT NULL DEFAULT '',
    station VARCHAR(50) DEFAULT 'Main Terminal',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE;
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'pending';
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS title TEXT;
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS message TEXT DEFAULT '';
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS station VARCHAR(50) DEFAULT 'Main Terminal';
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS type VARCHAR(50) DEFAULT 'SYSTEM_ALERT';
    ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;
END $$;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'Public access to notifications') THEN
        CREATE POLICY "Public access to notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;
GRANT ALL ON TABLE public.notifications TO anon, authenticated, service_role;
ALTER TABLE IF EXISTS public.notifications REPLICA IDENTITY FULL;

-- 7. Ensure Recipes table & Product is_raw_ingredient column
ALTER TABLE IF EXISTS public.products 
ADD COLUMN IF NOT EXISTS is_raw_ingredient BOOLEAN DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.recipes (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    raw_ingredient_id BIGINT REFERENCES public.inventories(id) ON DELETE CASCADE,
    quantity_used NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
    unit VARCHAR(50) NOT NULL DEFAULT 'portions',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'recipes' AND policyname = 'recipes_all_access') THEN
        CREATE POLICY recipes_all_access ON public.recipes FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;
GRANT ALL ON TABLE public.recipes TO anon, authenticated, service_role;
ALTER TABLE IF EXISTS public.recipes REPLICA IDENTITY FULL;

-- 8. Add all to Supabase Realtime Publication
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'attendances') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.attendances;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'system_activity_logs') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.system_activity_logs;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'recipes') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.recipes;
        END IF;

        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'inventories') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.inventories;
        END IF;
    END IF;
END $$;

