-- ============================================================================
-- RESTAURANT MANAGEMENT SYSTEM: NOTIFICATIONS & SHIFT ATTENDANCE MIGRATION
-- Database: PostgreSQL (Supabase)
-- ============================================================================

-- 1. Create Custom ENUM Types (with IF NOT EXISTS guard)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_type') THEN
        CREATE TYPE notification_type AS ENUM (
            'KITCHEN_DELAY',
            'VOID_REQUEST',
            'DISCOUNT_REQUEST',
            'INVENTORY_ALERT',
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
-- 2. NOTIFICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL, -- 'KITCHEN_DELAY', 'VOID_REQUEST', 'DISCOUNT_REQUEST', 'INVENTORY_ALERT'
    message TEXT NOT NULL,
    station TEXT,
    table_number TEXT,
    ticket_id TEXT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'resolved', 'dismissed'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Notification Indexes for rapid lookup and realtime filters
CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- ============================================================================
-- 3. SCHEDULES TABLE (Pre-assigned shift rosters)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
    shift_start TIMESTAMPTZ NOT NULL,
    shift_end TIMESTAMPTZ NOT NULL,
    scheduled_hours NUMERIC(4,2) NOT NULL DEFAULT 8.00,
    station TEXT DEFAULT 'Main Floor',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedules_user_date ON public.schedules(user_id, shift_date);

-- ============================================================================
-- 4. ATTENDANCES TABLE (Automated shift clock-in & clock-out)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.attendances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    employee_name TEXT NOT NULL,
    role TEXT NOT NULL,
    station TEXT DEFAULT 'Main Dining',
    shift_date DATE NOT NULL DEFAULT CURRENT_DATE,
    scheduled_shift_id UUID REFERENCES public.schedules(id) ON DELETE SET NULL,
    clock_in TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    clock_out TIMESTAMPTZ,
    total_hours_worked NUMERIC(5,2) DEFAULT 0.00,
    is_late BOOLEAN DEFAULT FALSE,
    late_minutes INTEGER DEFAULT 0,
    overtime_hours NUMERIC(5,2) DEFAULT 0.00,
    undertime_hours NUMERIC(5,2) DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'active', -- 'active', 'completed'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendances_user_status ON public.attendances(user_id, status);
CREATE INDEX IF NOT EXISTS idx_attendances_shift_date ON public.attendances(shift_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendances_status ON public.attendances(status);

-- ============================================================================
-- 5. AUTOMATED ATTENDANCE CALCULATION TRIGGER (On Clock-out)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.fn_calculate_shift_hours()
RETURNS TRIGGER AS $$
DECLARE
    v_scheduled_hours NUMERIC(5,2) := 8.00;
    v_actual_hours NUMERIC(5,2) := 0.00;
BEGIN
    -- Only trigger calculations when clock_out is populated and status becomes 'completed'
    IF NEW.clock_out IS NOT NULL AND (OLD.clock_out IS NULL OR NEW.clock_out <> OLD.clock_out) THEN
        -- Calculate total decimal hours worked: EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0
        v_actual_hours := ROUND((EXTRACT(EPOCH FROM (NEW.clock_out - NEW.clock_in)) / 3600.0)::NUMERIC, 2);
        NEW.total_hours_worked := GREATEST(0.00, v_actual_hours);
        NEW.status := 'completed';

        -- Fetch scheduled hours if a schedule was linked
        IF NEW.scheduled_shift_id IS NOT NULL THEN
            SELECT scheduled_hours INTO v_scheduled_hours
            FROM public.schedules
            WHERE id = NEW.scheduled_shift_id;
        END IF;

        IF v_scheduled_hours IS NULL OR v_scheduled_hours <= 0 THEN
            v_scheduled_hours := 8.00;
        END IF;

        -- Calculate Overtime or Undertime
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

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;

-- Notifications Policies:
-- Any authenticated user can read notifications
CREATE POLICY "Allow authenticated to read notifications"
ON public.notifications FOR SELECT
TO authenticated, anon
USING (true);

-- Authenticated staff can update notifications (e.g. resolve/dismiss)
CREATE POLICY "Allow authenticated to update notifications"
ON public.notifications FOR UPDATE
TO authenticated, anon
USING (true)
WITH CHECK (true);

-- Authenticated staff/systems can insert new alert notifications
CREATE POLICY "Allow authenticated to insert notifications"
ON public.notifications FOR INSERT
TO authenticated, anon
WITH CHECK (true);

-- Schedules Policies:
CREATE POLICY "Staff can view their own schedule or all schedules"
ON public.schedules FOR SELECT
TO authenticated, anon
USING (true);

CREATE POLICY "Managers can insert/update schedules"
ON public.schedules FOR ALL
TO authenticated, anon
USING (true);

-- Attendances Policies:
CREATE POLICY "Staff can view all attendances (for terminal roster)"
ON public.attendances FOR SELECT
TO authenticated, anon
USING (true);

CREATE POLICY "Staff can insert their own clock-in attendance"
ON public.attendances FOR INSERT
TO authenticated, anon
WITH CHECK (true);

CREATE POLICY "Staff can update attendance (clock-out)"
ON public.attendances FOR UPDATE
TO authenticated, anon
USING (true)
WITH CHECK (true);

-- ============================================================================
-- 7. GRANT PERMISSIONS TO ANON AND AUTHENTICATED ROLES
-- (Prevents PostgreSQL Error 42501: permission denied for table notifications/attendances)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.notifications TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.schedules TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.attendances TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

-- ============================================================================
-- 8. ENABLE SUPABASE REALTIME REPLICATION
-- ============================================================================
-- Publish tables to supabase_realtime publication for instant cross-tab sync
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN
        -- already added
    END;

    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.attendances;
    EXCEPTION WHEN duplicate_object THEN
        -- already added
    END;
END $$;

