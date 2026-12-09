-- ==============================================================================
-- 04_POS_CASHIER_WORKSPACE_HYDRATION.SQL
-- Cashier Register Sessions, Saved Carts Hydration, and Permissions
-- ==============================================================================

-- 0. FIX ATTENDANCE TRIGGER
CREATE OR REPLACE FUNCTION trg_fn_todo_late_shift_audit()
RETURNS TRIGGER AS $$
DECLARE
  v_emp_name TEXT := 'Staff Member';
  v_is_late BOOLEAN := false;
BEGIN
  IF NEW.sign_in_time IS NOT NULL AND NEW.scheduled_start_time IS NOT NULL THEN
    IF (NEW.sign_in_time::time > (NEW.scheduled_start_time + INTERVAL '5 minutes')) THEN
      v_is_late := true;
    END IF;
  END IF;

  IF v_is_late THEN
    SELECT name INTO v_emp_name FROM public.employees WHERE id = NEW.employee_id LIMIT 1;
    INSERT INTO public.terminal_todos (
      title,
      description,
      source_terminal,
      target_terminal,
      category,
      priority,
      reference_id,
      created_by_name
    ) VALUES (
      'Review Late Shift: ' || COALESCE(v_emp_name, 'Staff Member'),
      COALESCE(v_emp_name, 'Staff Member') || ' clocked in late. Log shift note or excuse.',
      'SYSTEM',
      'MANAGER',
      'SHIFT_AUDIT',
      'Medium',
      NEW.id::text,
      'Attendance Engine'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. POS REGISTER SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.pos_register_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cashier_id TEXT NOT NULL,
    cashier_name TEXT NOT NULL,
    terminal_name TEXT NOT NULL DEFAULT 'POS #01',
    station TEXT NOT NULL DEFAULT 'Front Counter',
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'CLOSED', 'PAUSED')),
    opening_cash NUMERIC NOT NULL DEFAULT 5000,
    cash_sales_total NUMERIC NOT NULL DEFAULT 0,
    card_sales_total NUMERIC NOT NULL DEFAULT 0,
    total_sales NUMERIC GENERATED ALWAYS AS (cash_sales_total + card_sales_total) STORED,
    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pos_register_cashier_status ON public.pos_register_sessions (cashier_id, status);

-- 2. POS SAVED CARTS TABLE (Hydration & Auto-Persist)
CREATE TABLE IF NOT EXISTS public.pos_saved_carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cashier_id TEXT NOT NULL,
    station_name TEXT NOT NULL DEFAULT 'POS #01',
    cart_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    cart_metadata JSONB DEFAULT '{}'::jsonb,
    customer_name TEXT,
    notes TEXT,
    total_amount NUMERIC NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'held', 'discarded', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pos_saved_carts_cashier ON public.pos_saved_carts (cashier_id, status);

-- 3. POS USER PREFERENCES TABLE
CREATE TABLE IF NOT EXISTS public.pos_user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cashier_id TEXT NOT NULL UNIQUE,
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. PERMISSIONS & RLS SETUP
ALTER TABLE public.pos_register_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_saved_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_user_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all on pos_register_sessions" ON public.pos_register_sessions;
CREATE POLICY "Allow all on pos_register_sessions" ON public.pos_register_sessions
FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on pos_saved_carts" ON public.pos_saved_carts;
CREATE POLICY "Allow all on pos_saved_carts" ON public.pos_saved_carts
FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all on pos_user_preferences" ON public.pos_user_preferences;
CREATE POLICY "Allow all on pos_user_preferences" ON public.pos_user_preferences
FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

-- Fix permissions for attendances, employees, and system_activity_logs
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'attendances') THEN
    ALTER TABLE public.attendances ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Allow all on attendances" ON public.attendances;
    CREATE POLICY "Allow all on attendances" ON public.attendances
    FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);
    GRANT ALL ON TABLE public.attendances TO anon, authenticated, service_role;
  END IF;

  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'employees') THEN
    GRANT ALL ON TABLE public.employees TO anon, authenticated, service_role;
  END IF;

  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'system_activity_logs') THEN
    ALTER TABLE public.system_activity_logs ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS "Allow all on system_activity_logs" ON public.system_activity_logs;
    CREATE POLICY "Allow all on system_activity_logs" ON public.system_activity_logs
    FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);
    GRANT ALL ON TABLE public.system_activity_logs TO anon, authenticated, service_role;
  END IF;
END $$;

GRANT ALL ON TABLE public.pos_register_sessions TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.pos_saved_carts TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.pos_user_preferences TO anon, authenticated, service_role;

-- 5. SEED INITIAL SESSIONS FOR EXISTING CASHIERS (If none exist)
INSERT INTO public.pos_register_sessions (cashier_id, cashier_name, terminal_name, station, status, opening_cash, cash_sales_total, card_sales_total)
SELECT 'EMP-8G5OM', 'Daniyal', 'POS #01', 'Front Counter POS', 'OPEN', 5000, 18500, 6000
WHERE NOT EXISTS (
    SELECT 1 FROM public.pos_register_sessions WHERE cashier_id = 'EMP-8G5OM' AND status = 'OPEN'
);

INSERT INTO public.pos_register_sessions (cashier_id, cashier_name, terminal_name, station, status, opening_cash, cash_sales_total, card_sales_total)
SELECT 'EMP-OJONL', 'Haris Javed', 'POS #02', 'Express Drive-Thru POS', 'OPEN', 5000, 12400, 8900
WHERE NOT EXISTS (
    SELECT 1 FROM public.pos_register_sessions WHERE cashier_id = 'EMP-OJONL' AND status = 'OPEN'
);

-- Seed attendances for cashiers if missing
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'attendances') THEN
    INSERT INTO public.attendances (employee_id, date, status, sign_in_time)
    SELECT 4, CURRENT_DATE, 'present', NOW() - INTERVAL '3 hours'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.attendances WHERE employee_id = 4 AND date = CURRENT_DATE
    );

    INSERT INTO public.attendances (employee_id, date, status, sign_in_time)
    SELECT 5, CURRENT_DATE, 'present', NOW() - INTERVAL '1 hour'
    WHERE NOT EXISTS (
      SELECT 1 FROM public.attendances WHERE employee_id = 5 AND date = CURRENT_DATE
    );
  END IF;
END $$;
