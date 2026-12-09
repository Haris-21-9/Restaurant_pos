-- ==============================================================================
-- 03_CROSS_TERMINAL_TODOS.SQL
-- Cross-Terminal Operational Todo System with Automated Triggers & Realtime Sync
-- ==============================================================================

-- 1. CENTRAL CROSS-TERMINAL TODOS TABLE
CREATE TABLE IF NOT EXISTS public.terminal_todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    source_terminal TEXT NOT NULL CHECK (source_terminal IN ('ADMIN', 'MANAGER', 'POS', 'KITCHEN', 'DELIVERY', 'SYSTEM')),
    target_terminal TEXT NOT NULL CHECK (target_terminal IN ('ADMIN', 'MANAGER', 'POS', 'KITCHEN', 'DELIVERY', 'ALL')),
    category TEXT NOT NULL CHECK (category IN (
        'CASH_DROP', 'VOID_AUDIT', 'STOCK_86_CHECK', 'PREP_BOTTLENECK', 'UNCLAIMED_DELIVERY',
        'FAILED_DROP', 'COD_HANDOVER', 'SHIFT_AUDIT', 'TERMINAL_ISSUE', 'FLOOR_CHECKLIST', 'CUSTOM_TASK'
    )),
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    reference_id TEXT,                       -- e.g., '#ORD-1095', 'POS-01', Rider UUID
    assigned_to_name TEXT,
    created_by_name TEXT NOT NULL,
    due_time TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    completed_by UUID
);

-- Indexes for lightning-fast queries across terminals
CREATE INDEX IF NOT EXISTS idx_terminal_todos_target_status ON public.terminal_todos (target_terminal, status);
CREATE INDEX IF NOT EXISTS idx_terminal_todos_created_at ON public.terminal_todos (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_terminal_todos_priority ON public.terminal_todos (priority);
CREATE INDEX IF NOT EXISTS idx_terminal_todos_category ON public.terminal_todos (category);

-- Enable Row Level Security and grant privileges
ALTER TABLE public.terminal_todos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon and authenticated all access to terminal_todos" ON public.terminal_todos;
CREATE POLICY "Allow anon and authenticated all access to terminal_todos"
ON public.terminal_todos
FOR ALL
TO anon, authenticated, service_role
USING (true)
WITH CHECK (true);

GRANT ALL ON TABLE public.terminal_todos TO anon, authenticated, service_role;

-- Enable Supabase Realtime replication (if permitted)
ALTER TABLE public.terminal_todos REPLICA IDENTITY FULL;
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.terminal_todos;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'supabase_realtime publication alter skipped: %', SQLERRM;
  END;
END $$;

-- 2. TRIGGER: AUTO-SPAWN MANAGER TODO WHEN RIDER ENDS SHIFT HOLDING COD CASH
CREATE OR REPLACE FUNCTION trg_fn_todo_rider_cod_handover()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.duty_status = 'OFFLINE' AND OLD.duty_status != 'OFFLINE' AND NEW.total_cod_held > 0 THEN
    INSERT INTO public.terminal_todos (
      title,
      description,
      source_terminal,
      target_terminal,
      category,
      priority,
      reference_id,
      created_by_name,
      metadata
    ) VALUES (
      'Collect COD Handover: ' || NEW.full_name,
      NEW.full_name || ' ended shift holding Rs. ' || NEW.total_cod_held || ' in cash. Verify trip count and collect cash.',
      'DELIVERY',
      'MANAGER',
      'COD_HANDOVER',
      'High',
      NEW.user_id::text,
      'System Trigger',
      jsonb_build_object('rider_name', NEW.full_name, 'cod_held', NEW.total_cod_held)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_todo_rider_cod ON public.rider_profiles;
CREATE TRIGGER trg_todo_rider_cod
AFTER UPDATE OF duty_status ON public.rider_profiles
FOR EACH ROW EXECUTE FUNCTION trg_fn_todo_rider_cod_handover();

-- 3. TRIGGER: AUTO-SPAWN MANAGER TODO ON LATE CLOCK-IN (> 5 MINS)
CREATE OR REPLACE FUNCTION trg_fn_todo_late_shift_audit()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_late = true THEN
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
      'Review Late Shift: ' || NEW.employee_name,
      NEW.employee_name || ' (' || NEW.role || ') clocked in ' || NEW.late_minutes || ' mins late. Log shift note or excuse.',
      'SYSTEM',
      'MANAGER',
      'SHIFT_AUDIT',
      CASE WHEN NEW.late_minutes >= 15 THEN 'High' ELSE 'Medium' END,
      NEW.id::text,
      'Attendance Engine'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_todo_late_shift ON public.attendances;
CREATE TRIGGER trg_todo_late_shift
AFTER INSERT ON public.attendances
FOR EACH ROW EXECUTE FUNCTION trg_fn_todo_late_shift_audit();

-- 4. TRIGGER: AUTO-SPAWN MANAGER TODO ON TERMINAL ISSUE / HARDWARE REPORT
CREATE OR REPLACE FUNCTION trg_fn_todo_terminal_issue()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.category IN ('SYSTEM_ERROR', 'TERMINAL_ISSUE') THEN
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
      'Resolve Terminal Issue: ' || NEW.title,
      NEW.message || ' (Reported by: ' || COALESCE(NEW.employee_name, 'Staff') || ')',
      NEW.origin_terminal,
      'MANAGER',
      'TERMINAL_ISSUE',
      CASE WHEN NEW.is_urgent THEN 'Urgent' ELSE 'High' END,
      NEW.id::text,
      COALESCE(NEW.employee_name, 'Terminal Telemetry')
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_todo_terminal_issue ON public.notifications;
CREATE TRIGGER trg_todo_terminal_issue
AFTER INSERT ON public.notifications
FOR EACH ROW EXECUTE FUNCTION trg_fn_todo_terminal_issue();
