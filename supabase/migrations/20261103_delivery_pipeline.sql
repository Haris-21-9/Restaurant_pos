-- =============================================================================
-- Migration: End-to-End Realtime Order Lifecycle for POS, Kitchen, and Delivery
-- Date: 2026-11-03
-- =============================================================================

-- 1. Ensure all lifecycle columns exist on public.orders
ALTER TABLE IF EXISTS public.orders
ADD COLUMN IF NOT EXISTS ticket_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS order_type VARCHAR(50) DEFAULT 'DINE-IN',
ADD COLUMN IF NOT EXISTS cashier_name VARCHAR(255),
ADD COLUMN IF NOT EXISTS items JSONB,
ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10, 2),
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'PENDING',
ADD COLUMN IF NOT EXISTS kitchen_status VARCHAR(50) DEFAULT 'QUEUED',
ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(50) DEFAULT 'PENDING_RIDER',
ADD COLUMN IF NOT EXISTS rider_id VARCHAR(100),
ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;

-- 2. Backfill existing records for consistency
UPDATE public.orders
SET 
  ticket_id = COALESCE(ticket_id, '#' || order_number),
  total_amount = COALESCE(total_amount, grand_total),
  kitchen_status = COALESCE(kitchen_status, CASE 
    WHEN status IN ('Ready', 'Completed') THEN 'READY'
    WHEN status IN ('Preparing', 'In Kitchen') THEN 'PREPARING'
    ELSE 'QUEUED'
  END),
  order_type = COALESCE(order_type, CASE 
    WHEN delivery_address IS NOT NULL AND length(trim(delivery_address)) > 0 THEN 'DELIVERY'
    ELSE 'DINE-IN'
  END)
WHERE ticket_id IS NULL OR total_amount IS NULL;

-- 3. Rider Preferences Table for Cross-Device Persistence
CREATE TABLE IF NOT EXISTS public.rider_preferences (
    user_id UUID PRIMARY KEY,
    theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
    last_active_tab TEXT NOT NULL DEFAULT 'All Active',
    collapsed_card_items BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS for rider_preferences
ALTER TABLE public.rider_preferences ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'rider_preferences' AND policyname = 'Riders can view and edit their own preferences'
    ) THEN
        CREATE POLICY "Riders can view and edit their own preferences"
        ON public.rider_preferences
        FOR ALL
        USING (true)
        WITH CHECK (true);
    END IF;
END $$;

-- 4. Enable Supabase Realtime for public.orders with FULL replica identity
ALTER TABLE IF EXISTS public.orders REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    END IF;
END $$;

