-- Real-Time Admin Notifications Schema & Automated Triggers

ALTER TABLE public.notifications 
ADD COLUMN IF NOT EXISTS origin_terminal TEXT DEFAULT 'SYSTEM',
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'GENERAL',
ADD COLUMN IF NOT EXISTS reference_id TEXT,
ADD COLUMN IF NOT EXISTS employee_name TEXT,
ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'unread',
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS resolved_by UUID;

-- Attendances schema & trigger
ALTER TABLE public.attendances
ADD COLUMN IF NOT EXISTS is_late BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS late_minutes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS employee_name TEXT,
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'Staff';

CREATE OR REPLACE FUNCTION trg_fn_admin_late_shift_alert()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.is_late = true THEN
        INSERT INTO public.notifications (
            origin_terminal, target_role, category, title, message, reference_id, employee_name, is_urgent
        ) VALUES (
            'SYSTEM', 'ALL', 'SHIFT_EXCEPTION',
            'Late Shift Clock-In: ' || COALESCE(NEW.employee_name, 'Staff'),
            COALESCE(NEW.employee_name, 'Staff') || ' (' || COALESCE(NEW.role, 'Staff') || ') clocked in ' || COALESCE(NEW.late_minutes, 0) || ' mins late.',
            NEW.id::text,
            NEW.employee_name,
            CASE WHEN COALESCE(NEW.late_minutes, 0) >= 15 THEN true ELSE false END
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_admin_late_shift ON public.attendances;
CREATE TRIGGER trg_admin_late_shift
AFTER INSERT ON public.attendances
FOR EACH ROW EXECUTE FUNCTION trg_fn_admin_late_shift_alert();

-- Rider profiles schema & trigger
ALTER TABLE public.rider_profiles
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS user_id TEXT;

UPDATE public.rider_profiles SET full_name = name WHERE full_name IS NULL AND name IS NOT NULL;

CREATE OR REPLACE FUNCTION trg_fn_admin_rider_cod_alert()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.duty_status = 'OFFLINE' AND OLD.duty_status != 'OFFLINE' AND COALESCE(NEW.total_cod_held, 0) > 0 THEN
        INSERT INTO public.notifications (
            origin_terminal, target_role, category, title, message, reference_id, employee_name, is_urgent, metadata
        ) VALUES (
            'DELIVERY', 'ALL', 'DELIVERY_ISSUE',
            'Unsettled COD Cash: ' || COALESCE(NEW.full_name, NEW.name, 'Rider'),
            COALESCE(NEW.full_name, NEW.name, 'Rider') || ' ended shift holding Rs. ' || NEW.total_cod_held || ' in Cash-on-Delivery.',
            COALESCE(NEW.user_id, NEW.rider_id, NEW.id::text),
            COALESCE(NEW.full_name, NEW.name, 'Rider'),
            true,
            jsonb_build_object('cod_held', NEW.total_cod_held, 'rider_name', COALESCE(NEW.full_name, NEW.name))
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_admin_rider_cod ON public.rider_profiles;
CREATE TRIGGER trg_admin_rider_cod
AFTER UPDATE OF duty_status ON public.rider_profiles
FOR EACH ROW EXECUTE FUNCTION trg_fn_admin_rider_cod_alert();

GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
