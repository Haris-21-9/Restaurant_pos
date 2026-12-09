-- ============================================================================
-- RESTAURANT MANAGEMENT SYSTEM: ENHANCED MANAGER REAL-TIME NOTIFICATIONS
-- Database: PostgreSQL (Supabase)
-- ============================================================================

-- 1. Ensure public.notifications has all operational routing columns
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS origin_terminal TEXT DEFAULT 'SYSTEM';
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS target_role TEXT DEFAULT 'MANAGER';
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'OPERATIONAL_ALERT';
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS reference_id TEXT;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS employee_name TEXT;
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN DEFAULT FALSE;

-- Ensure indexes for rapid real-time lookup
CREATE INDEX IF NOT EXISTS idx_notifications_target_role ON public.notifications(target_role);
CREATE INDEX IF NOT EXISTS idx_notifications_category ON public.notifications(category);
CREATE INDEX IF NOT EXISTS idx_notifications_is_urgent ON public.notifications(is_urgent);
CREATE INDEX IF NOT EXISTS idx_notifications_unread_pending ON public.notifications(is_read, status);

-- ============================================================================
-- 2. TRIGGER 1: AUTO-NOTIFY MANAGER ON LATE EMPLOYEE CLOCK-IN (> 5 MINUTES)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.trg_fn_notify_manager_late_shift()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_late = true THEN
        INSERT INTO public.notifications (
            origin_terminal,
            target_role,
            category,
            title,
            message,
            reference_id,
            employee_name,
            station,
            is_urgent,
            is_read,
            status,
            created_at
        ) VALUES (
            'SYSTEM',
            'MANAGER',
            'SHIFT_EXCEPTION',
            'Late Shift Clock-In: ' || NEW.employee_name,
            NEW.employee_name || ' (' || NEW.role || ') clocked in ' || NEW.late_minutes || ' mins late for today''s shift.',
            NEW.id::text,
            NEW.employee_name,
            COALESCE(NEW.station, 'Main Dining'),
            CASE WHEN NEW.late_minutes >= 15 THEN true ELSE false END,
            false,
            'pending',
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_late_shift_manager_alert ON public.attendances;
CREATE TRIGGER trg_late_shift_manager_alert
AFTER INSERT ON public.attendances
FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_manager_late_shift();

-- ============================================================================
-- 3. TRIGGER 2: AUTO-NOTIFY MANAGER WHEN RIDER ENDS SHIFT HOLDING COD CASH
-- ============================================================================
CREATE OR REPLACE FUNCTION public.trg_fn_notify_manager_rider_cod()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.duty_status = 'OFFLINE' AND OLD.duty_status != 'OFFLINE' AND COALESCE(NEW.total_cod_held, 0) > 0 THEN
        INSERT INTO public.notifications (
            origin_terminal,
            target_role,
            category,
            title,
            message,
            reference_id,
            employee_name,
            station,
            is_urgent,
            is_read,
            status,
            created_at
        ) VALUES (
            'DELIVERY',
            'MANAGER',
            'DELIVERY_ISSUE',
            'Rider Shift Close — Unsettled COD Cash',
            COALESCE(NEW.full_name, 'Rider') || ' ended shift holding Rs. ' || NEW.total_cod_held || ' in Cash-on-Delivery.',
            NEW.user_id::text,
            NEW.full_name,
            'Delivery Fleet',
            true,
            false,
            'pending',
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'rider_profiles'
    ) THEN
        DROP TRIGGER IF EXISTS trg_rider_cod_manager_alert ON public.rider_profiles;
        CREATE TRIGGER trg_rider_cod_manager_alert
        AFTER UPDATE OF duty_status ON public.rider_profiles
        FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_manager_rider_cod();
    END IF;
END $$;

-- ============================================================================
-- 4. TRIGGER 3: AUTO-NOTIFY MANAGER ON VOID / SUPERVISOR OVERRIDE REQUESTS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.trg_fn_notify_manager_order_override()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'void_requested' AND (OLD.status IS NULL OR OLD.status <> 'void_requested') THEN
        INSERT INTO public.notifications (
            origin_terminal,
            target_role,
            category,
            title,
            message,
            reference_id,
            station,
            table_number,
            ticket_id,
            is_urgent,
            is_read,
            status,
            created_at
        ) VALUES (
            'POS',
            'MANAGER',
            'VOID_REQUEST',
            'Supervisor Void Requested: ' || COALESCE(NEW.order_number, '#' || NEW.id::text),
            'Cashier requested supervisor authorization to void order ' || COALESCE(NEW.order_number, '#' || NEW.id::text) || ' (Rs. ' || COALESCE(NEW.grand_total, 0) || ').',
            NEW.id::text,
            'Front Counter POS',
            NEW.table_number,
            COALESCE(NEW.order_number, '#' || NEW.id::text),
            true,
            false,
            'pending',
            NOW()
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'orders'
    ) THEN
        DROP TRIGGER IF EXISTS trg_order_override_manager_alert ON public.orders;
        CREATE TRIGGER trg_order_override_manager_alert
        AFTER UPDATE OF status ON public.orders
        FOR EACH ROW EXECUTE FUNCTION public.trg_fn_notify_manager_order_override();
    END IF;
END $$;

-- ============================================================================
-- 5. GRANT PERMISSIONS TO PREVENT POSTGRESQL 42501 ERRORS
-- ============================================================================
GRANT ALL ON TABLE public.notifications TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- Ensure table is registered for Supabase Realtime replication
DO $$
BEGIN
    BEGIN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN
    END;
END $$;

