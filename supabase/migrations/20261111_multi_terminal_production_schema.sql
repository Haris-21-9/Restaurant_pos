-- ================================================================================
-- MASTER DATABASE SCHEMA & MIGRATION (SUPABASE POSTGRESQL)
-- Multi-Terminal Restaurant POS & Delivery Fleet Architecture
-- ================================================================================

-- 1. CENTRAL RESTAURANT ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id TEXT NOT NULL UNIQUE,          -- e.g., '#ORD-1092'
    order_type TEXT NOT NULL CHECK (order_type IN ('DINE_IN', 'TAKEAWAY', 'DELIVERY')),
    table_number TEXT,                       -- NULL for Delivery
    cashier_id UUID REFERENCES auth.users(id),
    cashier_name TEXT NOT NULL,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    tax NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    payment_method TEXT NOT NULL CHECK (payment_method IN ('CASH', 'COD', 'CARD', 'ONLINE')),
    payment_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'PAID')),
    
    -- Kitchen Display System (KDS) Status
    kitchen_status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (kitchen_status IN ('QUEUED', 'PREPARING', 'READY', 'COMPLETED')),
    kitchen_station TEXT DEFAULT 'Main Kitchen',
    kitchen_bumped_at TIMESTAMPTZ,

    -- Delivery Status Pipeline
    delivery_status TEXT DEFAULT 'NOT_APPLICABLE' CHECK (delivery_status IN (
        'NOT_APPLICABLE', 'OPEN_FOR_CLAIM', 'PENDING_RIDER', 'ASSIGNED', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'
    )),
    assigned_rider_id UUID REFERENCES auth.users(id),
    rider_name TEXT,
    rider_phone TEXT,
    rider_payout NUMERIC(10,2) DEFAULT 150.00,
    delivery_address TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    delivery_notes TEXT,
    google_maps_url TEXT,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. RIDER PROFILES & LIVE FLEET AVAILABILITY
CREATE TABLE IF NOT EXISTS public.rider_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    rider_type TEXT DEFAULT 'IN_HOUSE' CHECK (rider_type IN ('IN_HOUSE', 'FREELANCE')),
    vehicle_type TEXT DEFAULT 'BIKE' CHECK (vehicle_type IN ('BIKE', 'CAR', 'SCOOTER')),
    vehicle_plate TEXT,
    is_online BOOLEAN DEFAULT false,
    duty_status TEXT DEFAULT 'OFFLINE' CHECK (duty_status IN ('OFFLINE', 'IDLE_WAITING', 'BUSY_ON_TRIP')),
    active_orders_count INTEGER DEFAULT 0,
    wallet_balance NUMERIC(10,2) DEFAULT 0.00,
    total_cod_held NUMERIC(10,2) DEFAULT 0.00,
    last_status_change TIMESTAMPTZ DEFAULT NOW()
);

-- 3. RIDER PREFERENCES & WORKSPACE STATE PERSISTENCE
CREATE TABLE IF NOT EXISTS public.rider_preferences (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
    last_active_tab TEXT NOT NULL DEFAULT 'All Active',
    collapsed_card_items BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. STAFF SHIFT ATTENDANCE TRACKER
CREATE TABLE IF NOT EXISTS public.schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES auth.users(id) NOT NULL,
    employee_name TEXT NOT NULL,
    role TEXT NOT NULL,
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL
);

CREATE TABLE IF NOT EXISTS public.attendances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id UUID REFERENCES auth.users(id) NOT NULL,
    employee_name TEXT NOT NULL,
    role TEXT NOT NULL,
    shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
    clock_in TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    clock_out TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    is_late BOOLEAN DEFAULT false,
    late_minutes INTEGER DEFAULT 0,
    total_hours_worked NUMERIC(5,2) DEFAULT 0.00,
    overtime_hours NUMERIC(5,2) DEFAULT 0.00
);

-- 5. REAL-TIME NOTIFICATIONS & SYSTEM ERROR LOGS
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    origin_terminal TEXT NOT NULL CHECK (origin_terminal IN ('POS', 'KITCHEN', 'DELIVERY', 'MANAGER', 'ADMIN', 'SYSTEM')),
    target_role TEXT NOT NULL CHECK (target_role IN ('ALL', 'ADMIN', 'MANAGER', 'CASHIER', 'KITCHEN', 'RIDER')),
    category TEXT NOT NULL CHECK (category IN (
        'KITCHEN_DELAY', 'VOID_REQUEST', 'DELIVERY_ISSUE', 'SHIFT_EXCEPTION', 'INVENTORY_ALERT', 'SYSTEM_ERROR', 'TERMINAL_ISSUE', 'GENERAL'
    )),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    reference_id TEXT,
    employee_name TEXT,
    terminal_identifier TEXT,
    device_info JSONB DEFAULT '{}'::jsonb,
    error_stack TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    is_urgent BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'dismissed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id)
);

-- 6. AUDIT TRAILS & ACTIVITY LOGS (ADMIN TERMINAL)
CREATE TABLE IF NOT EXISTS public.system_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    terminal TEXT NOT NULL CHECK (terminal IN ('ADMIN', 'POS', 'KITCHEN', 'DELIVERY', 'MANAGER')),
    event_category TEXT NOT NULL CHECK (event_category IN ('AUTH', 'ORDER', 'INVENTORY', 'SHIFT', 'PAYMENT', 'KDS', 'TECHNICAL')),
    event_title TEXT NOT NULL,
    description TEXT NOT NULL,
    actor_id UUID REFERENCES auth.users(id),
    actor_name TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ATOMIC TRANSACTION FOR ORDER CLAIM POOL (PREVENTS RACE CONDITIONS)
CREATE OR REPLACE FUNCTION claim_delivery_order(p_order_id UUID, p_rider_id UUID, p_rider_name TEXT)
RETURNS JSONB AS $$
DECLARE
    v_order RECORD;
BEGIN
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
      AND delivery_status = 'OPEN_FOR_CLAIM'
      AND assigned_rider_id IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'message', 'Sorry! Another rider has already accepted this delivery run.'
        );
    END IF;

    UPDATE public.orders
    SET assigned_rider_id = p_rider_id,
        rider_name = p_rider_name,
        delivery_status = 'ASSIGNED',
        updated_at = NOW()
    WHERE id = p_order_id;

    UPDATE public.rider_profiles
    SET duty_status = 'BUSY_ON_TRIP'
    WHERE user_id = p_rider_id;

    INSERT INTO public.system_activity_logs (terminal, event_category, event_title, description, actor_id, actor_name)
    VALUES (
        'DELIVERY',
        'ORDER',
        'Order Claimed',
        'Rider ' || p_rider_name || ' claimed open delivery ticket ' || v_order.ticket_id,
        p_rider_id,
        p_rider_name
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Order claimed successfully! Head to kitchen counter for pickup.'
    );
END;
$$ LANGUAGE plpgsql;

-- 8. AUTOMATIC RIDER AVAILABILITY & DUTY STATUS TRIGGER
CREATE OR REPLACE FUNCTION update_rider_availability()
RETURNS TRIGGER AS $$
DECLARE
    v_rider_id UUID;
    v_active_count INTEGER;
BEGIN
    v_rider_id := COALESCE(NEW.assigned_rider_id, OLD.assigned_rider_id);

    IF v_rider_id IS NOT NULL THEN
        SELECT COUNT(*) INTO v_active_count
        FROM public.orders
        WHERE assigned_rider_id = v_rider_id
          AND order_type = 'DELIVERY'
          AND delivery_status IN ('ASSIGNED', 'PICKED_UP', 'OUT_FOR_DELIVERY');

        UPDATE public.rider_profiles
        SET active_orders_count = v_active_count,
            duty_status = CASE
                WHEN is_online = false THEN 'OFFLINE'
                WHEN v_active_count = 0 THEN 'IDLE_WAITING'
                ELSE 'BUSY_ON_TRIP'
            END,
            last_status_change = NOW()
        WHERE user_id = v_rider_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_rider_availability_sync ON public.orders;
CREATE TRIGGER trg_rider_availability_sync
AFTER INSERT OR UPDATE OF delivery_status, assigned_rider_id ON public.orders
FOR EACH ROW EXECUTE FUNCTION update_rider_availability();

-- 9. PERMISSIONS & POLICIES
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public access to orders" ON public.orders;
CREATE POLICY "Public access to orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access to rider_profiles" ON public.rider_profiles;
CREATE POLICY "Public access to rider_profiles" ON public.rider_profiles FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access to rider_preferences" ON public.rider_preferences;
CREATE POLICY "Public access to rider_preferences" ON public.rider_preferences FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access to schedules" ON public.schedules;
CREATE POLICY "Public access to schedules" ON public.schedules FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access to attendances" ON public.attendances;
CREATE POLICY "Public access to attendances" ON public.attendances FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access to notifications" ON public.notifications;
CREATE POLICY "Public access to notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public access to system_activity_logs" ON public.system_activity_logs;
CREATE POLICY "Public access to system_activity_logs" ON public.system_activity_logs FOR ALL USING (true) WITH CHECK (true);

-- 10. ENABLE SUPABASE REALTIME REPLICATION FOR ALL CHANNELS
ALTER TABLE IF EXISTS public.orders REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.rider_profiles REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.rider_preferences REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.attendances REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.notifications REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.system_activity_logs REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'orders') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'rider_profiles') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.rider_profiles;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'rider_preferences') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.rider_preferences;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'attendances') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.attendances;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'system_activity_logs') THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.system_activity_logs;
        END IF;
    END IF;
END $$;

