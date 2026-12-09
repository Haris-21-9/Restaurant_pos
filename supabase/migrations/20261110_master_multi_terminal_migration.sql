-- ============================================================================
-- RESTAURANT MULTI-TERMINAL MANAGEMENT SYSTEM
-- MASTER PRODUCTION CONSOLIDATED DATABASE MIGRATION
-- Database: PostgreSQL 15+ (Supabase)
-- ============================================================================

-- 1. EXTENSIONS & CUSTOM ENUM TYPES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_type') THEN
        CREATE TYPE notification_type AS ENUM (
            'KITCHEN_DELAY',
            'VOID_REQUEST',
            'DISCOUNT_REQUEST',
            'INVENTORY_ALERT',
            'SHIFT_ALERT',
            'DELIVERY_PICKUP',
            'TABLE_CALL'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_status') THEN
        CREATE TYPE notification_status AS ENUM (
            'pending',
            'resolved',
            'dismissed'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'attendance_status') THEN
        CREATE TYPE attendance_status AS ENUM (
            'active',
            'completed'
        );
    END IF;
END $$;

-- ============================================================================
-- 2. PUBLIC.ORDERS TABLE (Real-time Order Lifecycle Pipeline)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
    id BIGSERIAL PRIMARY KEY,
    order_number VARCHAR(100) UNIQUE,
    ticket_id VARCHAR(100),
    order_type VARCHAR(50) NOT NULL DEFAULT 'DINE-IN', -- 'DINE-IN', 'TAKEAWAY', 'DELIVERY'
    status VARCHAR(50) NOT NULL DEFAULT 'Pending',
    kitchen_status VARCHAR(50) NOT NULL DEFAULT 'QUEUED', -- 'QUEUED', 'PREPARING', 'READY', 'SERVED'
    delivery_status VARCHAR(50) NOT NULL DEFAULT 'PENDING_RIDER', -- 'OPEN_FOR_CLAIM', 'ASSIGNED', 'PICKED UP', 'ON ROUTE', 'DELIVERED', 'CANCELLED'
    table_number VARCHAR(50),
    customer_name VARCHAR(255),
    customer_phone VARCHAR(50),
    delivery_address TEXT,
    rider_id TEXT,
    assigned_rider_name VARCHAR(255),
    cashier_name VARCHAR(255),
    items JSONB DEFAULT '[]'::jsonb,
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    tax NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    discount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    grand_total NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    payment_method VARCHAR(50) NOT NULL DEFAULT 'CASH', -- 'CASH', 'CARD', 'COD', 'ONLINE'
    payment_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    notes TEXT,
    picked_up_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure all columns exist if table was already created
ALTER TABLE IF EXISTS public.orders
ADD COLUMN IF NOT EXISTS ticket_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS order_type VARCHAR(50) DEFAULT 'DINE-IN',
ADD COLUMN IF NOT EXISTS kitchen_status VARCHAR(50) DEFAULT 'QUEUED',
ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(50) DEFAULT 'PENDING_RIDER',
ADD COLUMN IF NOT EXISTS rider_id TEXT,
ADD COLUMN IF NOT EXISTS assigned_rider_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS cashier_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS items JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12, 2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(12, 2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'PENDING',
ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_kitchen_status ON public.orders(kitchen_status);
CREATE INDEX IF NOT EXISTS idx_orders_delivery_status ON public.orders(delivery_status);
CREATE INDEX IF NOT EXISTS idx_orders_rider_id ON public.orders(rider_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);

-- ============================================================================
-- 3. RIDER PROFILES & RIDER PREFERENCES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.rider_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rider_id TEXT UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    is_online BOOLEAN NOT NULL DEFAULT true,
    duty_status VARCHAR(50) NOT NULL DEFAULT 'IDLE_WAITING' CHECK (duty_status IN ('IDLE_WAITING', 'BUSY_ON_TRIP', 'OFFLINE')),
    active_orders_count INTEGER NOT NULL DEFAULT 0,
    vehicle_type VARCHAR(50) DEFAULT 'Motorcycle',
    cod_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    last_status_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE IF EXISTS public.rider_profiles
ADD COLUMN IF NOT EXISTS cod_balance NUMERIC(12, 2) DEFAULT 0.00;

CREATE INDEX IF NOT EXISTS idx_rider_profiles_duty ON public.rider_profiles(duty_status);
CREATE INDEX IF NOT EXISTS idx_rider_profiles_online ON public.rider_profiles(is_online);

CREATE TABLE IF NOT EXISTS public.rider_preferences (
    user_id TEXT PRIMARY KEY,
    theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
    last_active_tab TEXT NOT NULL DEFAULT 'All Active',
    collapsed_card_items BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed Initial Riders
INSERT INTO public.rider_profiles (rider_id, name, phone, is_online, duty_status, active_orders_count, vehicle_type, cod_balance, last_status_changed_at)
VALUES 
  ('rider-1', 'Bilal Khan', '+92 321 4567890', true, 'IDLE_WAITING', 0, 'Yamaha YBR', 0.00, NOW() - INTERVAL '15 minutes'),
  ('rider-2', 'Zubair Ahmed', '+92 333 9876543', true, 'BUSY_ON_TRIP', 1, 'Suzuki GS150', 2450.00, NOW() - INTERVAL '10 minutes'),
  ('rider-3', 'Hamza Tariq', '+92 312 3456789', false, 'OFFLINE', 0, 'Super Power 70', 0.00, NOW() - INTERVAL '2 hours'),
  ('rider-4', 'Farhan Akhtar', '+92 300 1234567', true, 'IDLE_WAITING', 0, 'Honda 125', 1200.00, NOW() - INTERVAL '35 minutes')
ON CONFLICT (rider_id) DO UPDATE SET
  name = EXCLUDED.name,
  phone = EXCLUDED.phone,
  is_online = EXCLUDED.is_online,
  duty_status = EXCLUDED.duty_status,
  updated_at = NOW();

-- ============================================================================
-- 4. NOTIFICATIONS TABLE (Synchronized Across Navbar Bell & Sidebar)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL, -- 'KITCHEN_DELAY', 'VOID_REQUEST', 'DISCOUNT_REQUEST', 'INVENTORY_ALERT', 'SHIFT_ALERT', 'DELIVERY_PICKUP'
    message TEXT NOT NULL,
    station TEXT DEFAULT 'Main Floor',
    table_number TEXT,
    ticket_id TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'resolved', 'dismissed'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID
);

CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- ============================================================================
-- 5. SCHEDULES & ATTENDANCES (Automated Shift Attendance Tracking Engine)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    employee_code VARCHAR(100),
    employee_name VARCHAR(255) NOT NULL,
    role VARCHAR(100) NOT NULL,
    shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
    shift_start TIMESTAMPTZ NOT NULL,
    shift_end TIMESTAMPTZ NOT NULL,
    scheduled_hours NUMERIC(5,2) NOT NULL DEFAULT 8.00,
    station VARCHAR(100) DEFAULT 'Main Floor',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedules_user_date ON public.schedules(user_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_schedules_name_date ON public.schedules(employee_name, shift_date);

CREATE TABLE IF NOT EXISTS public.attendances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    employee_code VARCHAR(100),
    employee_name VARCHAR(255) NOT NULL,
    role VARCHAR(100) NOT NULL,
    station VARCHAR(100) DEFAULT 'Main Floor',
    shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
    scheduled_shift_id UUID REFERENCES public.schedules(id) ON DELETE SET NULL,
    clock_in TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    clock_out TIMESTAMPTZ,
    total_hours_worked NUMERIC(5,2) DEFAULT 0.00,
    is_late BOOLEAN DEFAULT FALSE,
    late_minutes INTEGER DEFAULT 0,
    overtime_hours NUMERIC(5,2) DEFAULT 0.00,
    undertime_hours NUMERIC(5,2) DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'active', 'completed'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendances_active_date ON public.attendances(shift_date, status);
CREATE INDEX IF NOT EXISTS idx_attendances_user_status ON public.attendances(user_id, status);

-- Trigger: Automatically calculate hours worked, overtime, and undertime on clock out
CREATE OR REPLACE FUNCTION public.fn_calculate_shift_hours()
RETURNS TRIGGER AS $$
DECLARE
    v_scheduled_hours NUMERIC(5,2) := 8.00;
    v_actual_hours NUMERIC(5,2) := 0.00;
BEGIN
    IF NEW.clock_out IS NOT NULL AND (OLD.clock_out IS NULL OR NEW.clock_out <> OLD.clock_out) THEN
        v_actual_hours := ROUND((EXTRACT(EPOCH FROM (NEW.clock_out - NEW.clock_in)) / 3600.0)::NUMERIC, 2);
        NEW.total_hours_worked := GREATEST(0.00, v_actual_hours);
        NEW.status := 'completed';

        IF NEW.scheduled_shift_id IS NOT NULL THEN
            SELECT scheduled_hours INTO v_scheduled_hours
            FROM public.schedules
            WHERE id = NEW.scheduled_shift_id;
        END IF;

        IF v_scheduled_hours IS NULL OR v_scheduled_hours <= 0 THEN
            v_scheduled_hours := 8.00;
        END IF;

        IF NEW.total_hours_worked > v_scheduled_hours THEN
            NEW.overtime_hours := ROUND(NEW.total_hours_worked - v_scheduled_hours, 2);
            NEW.undertime_hours := 0.00;
        ELSE
            NEW.overtime_hours := 0.00;
            NEW.undertime_hours := ROUND(v_scheduled_hours - NEW.total_hours_worked, 2);
        END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_attendance_calculate_hours ON public.attendances;
CREATE TRIGGER trg_attendance_calculate_hours
BEFORE UPDATE ON public.attendances
FOR EACH ROW
EXECUTE FUNCTION public.fn_calculate_shift_hours();

-- RPC: Atomic Clock-in Stored Procedure
CREATE OR REPLACE FUNCTION public.clock_in_staff(
    p_user_id UUID,
    p_employee_code TEXT,
    p_employee_name TEXT,
    p_role TEXT,
    p_station TEXT DEFAULT 'Main Floor'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_schedule RECORD;
    v_attendance_id UUID;
    v_is_late BOOLEAN := FALSE;
    v_late_minutes INTEGER := 0;
    v_now TIMESTAMPTZ := NOW();
BEGIN
    -- Check if already active attendance exists for today
    SELECT id INTO v_attendance_id
    FROM public.attendances
    WHERE employee_name = p_employee_name
      AND shift_date = CURRENT_DATE
      AND status = 'active'
    LIMIT 1;

    IF v_attendance_id IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', true,
            'message', 'Already clocked in',
            'attendance_id', v_attendance_id,
            'is_late', false
        );
    END IF;

    -- Look up today's schedule for this employee
    SELECT * INTO v_schedule
    FROM public.schedules
    WHERE (user_id = p_user_id OR employee_name ILIKE p_employee_name)
      AND shift_date = CURRENT_DATE
    ORDER BY shift_start ASC
    LIMIT 1;

    -- Evaluate late clock-in (> 5 minutes past shift_start)
    IF v_schedule.id IS NOT NULL THEN
        IF v_now > (v_schedule.shift_start + INTERVAL '5 minutes') THEN
            v_is_late := TRUE;
            v_late_minutes := ROUND(EXTRACT(EPOCH FROM (v_now - v_schedule.shift_start)) / 60.0);
        END IF;
    END IF;

    -- Insert active attendance record
    INSERT INTO public.attendances (
        user_id,
        employee_code,
        employee_name,
        role,
        station,
        shift_date,
        scheduled_shift_id,
        clock_in,
        is_late,
        late_minutes,
        status
    )
    VALUES (
        p_user_id,
        p_employee_code,
        p_employee_name,
        p_role,
        COALESCE(p_station, v_schedule.station, 'Main Floor'),
        CURRENT_DATE,
        v_schedule.id,
        v_now,
        v_is_late,
        v_late_minutes,
        'active'
    )
    RETURNING id INTO v_attendance_id;

    -- Log system activity
    INSERT INTO public.system_activity_logs (
        terminal_badge,
        page_name,
        action,
        actor,
        category,
        route
    )
    VALUES (
        UPPER(p_role),
        'Shift Attendance',
        p_employee_name || ' clocked in for ' || p_role || ' shift' || CASE WHEN v_is_late THEN ' (Late by ' || v_late_minutes || 'm)' ELSE '' END,
        p_employee_name,
        'pos',
        '/admin/dashboard'
    );

    -- Trigger shift alert notification if employee is late
    IF v_is_late THEN
        INSERT INTO public.notifications (
            type,
            message,
            station,
            status
        )
        VALUES (
            'SHIFT_ALERT',
            p_employee_name || ' clocked in ' || v_late_minutes || ' minutes late for scheduled shift.',
            COALESCE(p_station, 'Main Floor'),
            'pending'
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'attendance_id', v_attendance_id,
        'is_late', v_is_late,
        'late_minutes', v_late_minutes
    );
END;
$$;

-- RPC: Atomic Clock-out Stored Procedure
CREATE OR REPLACE FUNCTION public.clock_out_staff(
    p_employee_name TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_attendance RECORD;
BEGIN
    SELECT * INTO v_attendance
    FROM public.attendances
    WHERE employee_name = p_employee_name
      AND status = 'active'
    ORDER BY clock_in DESC
    LIMIT 1;

    IF v_attendance.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'No active attendance found');
    END IF;

    UPDATE public.attendances
    SET
        clock_out = NOW(),
        status = 'completed'
    WHERE id = v_attendance.id;

    -- Log system activity
    INSERT INTO public.system_activity_logs (
        terminal_badge,
        page_name,
        action,
        actor,
        category,
        route
    )
    VALUES (
        UPPER(v_attendance.role),
        'Shift Attendance',
        p_employee_name || ' ended active shift & clocked out',
        p_employee_name,
        'pos',
        '/admin/dashboard'
    );

    RETURN jsonb_build_object('success', true, 'attendance_id', v_attendance.id);
END;
$$;

-- ============================================================================
-- 6. PUBLIC.SYSTEM_ACTIVITY_LOGS (Real-time Audit Trail Feed)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.system_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    terminal_badge VARCHAR(50) NOT NULL, -- 'ADMIN', 'POS', 'KITCHEN', 'DELIVERY', 'INVENTORY'
    page_name VARCHAR(255) NOT NULL,     -- 'Orders', 'POS Terminal', 'Kitchen Terminal', etc.
    action TEXT NOT NULL,                -- e.g. "Verified & confirmed customer Dine-in order #ORD-1049 (Rs. 3,450)"
    actor VARCHAR(255) NOT NULL,         -- e.g. "Cashier Terminal #01", "Kitchen Display (KDS)"
    category VARCHAR(50) NOT NULL DEFAULT 'all', -- 'admin', 'pos', 'kitchen', 'delivery', 'inventory'
    route VARCHAR(255) DEFAULT '/admin/dashboard',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.system_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_category ON public.system_activity_logs(category);
CREATE INDEX IF NOT EXISTS idx_activity_logs_badge ON public.system_activity_logs(terminal_badge);

-- Seed Initial System Activity Feed
INSERT INTO public.system_activity_logs (terminal_badge, page_name, action, actor, category, route, created_at)
VALUES
  ('POS', 'Orders', 'Verified & confirmed customer Dine-in order #ORD-1049 (Rs. 3,450)', 'Cashier Terminal #01', 'pos', '/orders', NOW() - INTERVAL '3 minutes'),
  ('POS', 'POS Terminal', 'Audited live register #01 opening float & terminal cashier session', 'Cashier Terminal #01', 'pos', '/orders', NOW() - INTERVAL '12 minutes'),
  ('KITCHEN', 'Kitchen Terminal', 'Monitored active kitchen prep queue for ''Special Chicken Karahi'' & ''Beef Biryani''', 'Kitchen Display (KDS)', 'kitchen', '/kds', NOW() - INTERVAL '24 minutes'),
  ('ADMIN', 'Product Management', 'Menu pricing & recipe specifications updated for seasonal handi dishes', 'Administrator', 'admin', '/product-listing', NOW() - INTERVAL '14 days'),
  ('DELIVERY', 'Delivery Terminal', 'Dispatched takeaway parcel #ORD-1048 to Rider Bilal Khan (Rs. 1,850)', 'Delivery Dispatch', 'delivery', '/delivery', NOW() - INTERVAL '40 minutes')
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 7. ATOMIC DELIVERY ORDER CLAIM TRANSACTION FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_delivery_order(
    p_order_id BIGINT,
    p_rider_id TEXT,
    p_rider_name TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order RECORD;
BEGIN
    -- Atomically lock order row for update
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'reason', 'Order not found');
    END IF;

    -- Verify it is still open for claim
    IF v_order.delivery_status <> 'OPEN_FOR_CLAIM' AND COALESCE(v_order.status, '') <> 'OPEN_FOR_CLAIM' THEN
        RETURN jsonb_build_object('success', false, 'reason', 'Already claimed by another rider');
    END IF;

    -- Atomically assign order to claiming rider
    UPDATE public.orders
    SET
        status = 'ASSIGNED',
        delivery_status = 'ASSIGNED',
        rider_id = p_rider_id,
        assigned_rider_name = p_rider_name,
        notes = CASE 
            WHEN notes IS NULL OR length(trim(notes)) = 0 THEN 'Assigned to Rider: ' || p_rider_name || ' (' || p_rider_id || ')'
            WHEN notes LIKE '%Rider:%' THEN regexp_replace(notes, 'Rider:\s*[^.]*', 'Rider: ' || p_rider_name || ' (' || p_rider_id || ')')
            ELSE notes || ' • Assigned to Rider: ' || p_rider_name || ' (' || p_rider_id || ')'
        END,
        updated_at = NOW()
    WHERE id = p_order_id;

    -- Update rider profile status
    UPDATE public.rider_profiles
    SET
        active_orders_count = active_orders_count + 1,
        duty_status = 'BUSY_ON_TRIP',
        updated_at = NOW()
    WHERE rider_id = p_rider_id;

    -- Record in System Activity Logs
    INSERT INTO public.system_activity_logs (
        terminal_badge,
        page_name,
        action,
        actor,
        category,
        route
    )
    VALUES (
        'DELIVERY',
        'Delivery Terminal',
        p_rider_name || ' claimed delivery order #' || COALESCE(v_order.ticket_id, v_order.order_number, p_order_id::text) || ' (Rs. ' || COALESCE(v_order.total_amount, v_order.grand_total, 0)::text || ')',
        p_rider_name,
        'delivery',
        '/delivery'
    );

    RETURN jsonb_build_object('success', true, 'order_id', p_order_id, 'rider_name', p_rider_name);
END;
$$;

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES & PERMISSIONS
-- ============================================================================
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_activity_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    -- Orders
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'orders' AND policyname = 'Public access to orders') THEN
        CREATE POLICY "Public access to orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- Rider Profiles
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'rider_profiles' AND policyname = 'Public access to rider profiles') THEN
        CREATE POLICY "Public access to rider profiles" ON public.rider_profiles FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- Rider Preferences
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'rider_preferences' AND policyname = 'Public access to rider preferences') THEN
        CREATE POLICY "Public access to rider preferences" ON public.rider_preferences FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- Notifications
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'Public access to notifications') THEN
        CREATE POLICY "Public access to notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- Schedules
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'schedules' AND policyname = 'Public access to schedules') THEN
        CREATE POLICY "Public access to schedules" ON public.schedules FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- Attendances
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'attendances' AND policyname = 'Public access to attendances') THEN
        CREATE POLICY "Public access to attendances" ON public.attendances FOR ALL USING (true) WITH CHECK (true);
    END IF;

    -- System Activity Logs
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'system_activity_logs' AND policyname = 'Public access to system_activity_logs') THEN
        CREATE POLICY "Public access to system_activity_logs" ON public.system_activity_logs FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;

-- Permissions Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.orders TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.rider_profiles TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.rider_preferences TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.notifications TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.schedules TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.attendances TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.system_activity_logs TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_delivery_order(BIGINT, TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.clock_in_staff(UUID, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.clock_out_staff(TEXT) TO anon, authenticated, service_role;

-- ============================================================================
-- 9. SUPABASE REALTIME REPLICATION (FULL REPLICA IDENTITY)
-- ============================================================================
ALTER TABLE IF EXISTS public.orders REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.rider_profiles REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.rider_preferences REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.notifications REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.attendances REPLICA IDENTITY FULL;
ALTER TABLE IF EXISTS public.system_activity_logs REPLICA IDENTITY FULL;

DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    EXCEPTION WHEN duplicate_object THEN END;

    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.rider_profiles;
    EXCEPTION WHEN duplicate_object THEN END;

    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.rider_preferences;
    EXCEPTION WHEN duplicate_object THEN END;

    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN END;

    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.attendances;
    EXCEPTION WHEN duplicate_object THEN END;

    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.system_activity_logs;
    EXCEPTION WHEN duplicate_object THEN END;
END $$;

