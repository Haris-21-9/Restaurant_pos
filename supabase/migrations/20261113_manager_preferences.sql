-- =============================================================================
-- Migration: Manager Preferences & Workspace State Persistence
-- Date: 2026-11-13
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.manager_preferences (
    manager_id TEXT PRIMARY KEY,
    zone_filter TEXT DEFAULT 'ALL',
    terminal_filter TEXT DEFAULT 'ALL',
    pinned_notes TEXT DEFAULT '',
    theme TEXT DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
    notification_counts JSONB DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.manager_preferences ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'manager_preferences' AND policyname = 'Public access to manager_preferences'
    ) THEN
        CREATE POLICY "Public access to manager_preferences"
        ON public.manager_preferences FOR ALL
        USING (true) WITH CHECK (true);
    END IF;
END $$;

-- Enable Realtime
ALTER TABLE IF EXISTS public.manager_preferences REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'manager_preferences'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.manager_preferences;
    END IF;
END $$;

