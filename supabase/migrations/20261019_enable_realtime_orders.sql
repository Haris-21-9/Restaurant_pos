-- Enable Realtime and status column for orders table
ALTER TABLE IF EXISTS public.orders 
ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Pending';

-- Ensure all column changes are published in Realtime events
ALTER TABLE IF EXISTS public.orders REPLICA IDENTITY FULL;

-- Add orders table to supabase_realtime publication
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    END IF;
END $$;
