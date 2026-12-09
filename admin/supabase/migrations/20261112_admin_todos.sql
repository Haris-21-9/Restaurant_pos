-- =========================================================================
-- ADMIN OPERATIONAL TODOS & AUTOMATIC TERMINAL TASK GENERATION
-- =========================================================================

-- 1. ADMIN OPERATIONAL TODOS TABLE
CREATE TABLE IF NOT EXISTS public.admin_todos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,                             -- e.g., "Settle COD Cash - Rider Farhan"
    description TEXT,                                -- e.g., "Collected Rs. 5,090 from 3 orders. Shift ended."
    source_terminal TEXT NOT NULL CHECK (source_terminal IN ('POS', 'KITCHEN', 'DELIVERY', 'MANAGER', 'ADMIN', 'SYSTEM')),
    category TEXT NOT NULL CHECK (category IN (
        'CASH_SETTLEMENT', 'TERMINAL_ERROR', 'INVENTORY_86', 'SHIFT_APPROVAL', 'ORDER_OVERRIDE', 'CUSTOM_TASK'
    )),
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
    due_date TIMESTAMPTZ,
    assigned_to UUID REFERENCES auth.users(id),     -- Admin user ID
    created_by UUID REFERENCES auth.users(id),
    related_entity_id TEXT,                         -- e.g., Rider ID, Order '#ORD-1092', Notification ID
    metadata JSONB DEFAULT '{}'::jsonb,             -- e.g., { "amount": 5090, "rider_name": "Farhan" }
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES auth.users(id)
);

-- Enable Supabase Realtime so tasks appear live across terminals
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_todos;

-- Enable Row Level Security with full access for restaurant administration
ALTER TABLE public.admin_todos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow read on admin_todos" ON public.admin_todos
    FOR SELECT USING (true);

CREATE POLICY "Allow insert on admin_todos" ON public.admin_todos
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow update on admin_todos" ON public.admin_todos
    FOR UPDATE USING (true);

CREATE POLICY "Allow delete on admin_todos" ON public.admin_todos
    FOR DELETE USING (true);

-- 2. AUTOMATIC TODO GENERATION TRIGGERS

-- A. Auto-create Todo when a rider ends shift with uncollected COD cash
CREATE OR REPLACE FUNCTION trg_fn_create_rider_settlement_todo()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.duty_status = 'OFFLINE' AND OLD.duty_status != 'OFFLINE' AND COALESCE(NEW.total_cod_held, 0) > 0 THEN
        INSERT INTO public.admin_todos (
            title,
            description,
            source_terminal,
            category,
            priority,
            related_entity_id,
            metadata
        ) VALUES (
            'Reconcile COD Cash: ' || NEW.full_name,
            'Rider clocked out holding Rs. ' || NEW.total_cod_held || ' in cash. Collect and deposit into safe.',
            'DELIVERY',
            'CASH_SETTLEMENT',
            'High',
            NEW.user_id::text,
            jsonb_build_object('rider_name', NEW.full_name, 'cod_held', NEW.total_cod_held)
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_rider_cod_settlement_todo
AFTER UPDATE OF duty_status ON public.rider_profiles
FOR EACH ROW EXECUTE FUNCTION trg_fn_create_rider_settlement_todo();

-- B. Auto-create Todo when a terminal error or issue is reported
CREATE OR REPLACE FUNCTION trg_fn_create_terminal_issue_todo()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.category IN ('SYSTEM_ERROR', 'TERMINAL_ISSUE') THEN
        INSERT INTO public.admin_todos (
            title,
            description,
            source_terminal,
            category,
            priority,
            related_entity_id
        ) VALUES (
            'Fix Issue: ' || NEW.title,
            NEW.message || ' (Reported by: ' || COALESCE(NEW.employee_name, 'Staff') || ')',
            NEW.origin_terminal,
            'TERMINAL_ERROR',
            CASE WHEN NEW.is_urgent THEN 'Urgent' ELSE 'Medium' END,
            NEW.id::text
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_notification_to_todo
AFTER INSERT ON public.notifications
FOR EACH ROW EXECUTE FUNCTION trg_fn_create_terminal_issue_todo();

