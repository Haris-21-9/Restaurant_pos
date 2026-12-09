-- =============================================================================
-- Migration: Real-Time Rider Availability Management
-- Date: 2026-11-03
-- =============================================================================

-- 1. Create public.rider_profiles table
CREATE TABLE IF NOT EXISTS public.rider_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rider_id TEXT UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    is_online BOOLEAN NOT NULL DEFAULT true,
    duty_status VARCHAR(50) NOT NULL DEFAULT 'IDLE_WAITING' CHECK (duty_status IN ('IDLE_WAITING', 'BUSY_ON_TRIP', 'OFFLINE')),
    active_orders_count INTEGER NOT NULL DEFAULT 0,
    vehicle_type VARCHAR(50) DEFAULT 'Motorcycle',
    last_status_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Seed Default Operational Riders
INSERT INTO public.rider_profiles (rider_id, name, phone, is_online, duty_status, active_orders_count, vehicle_type, last_status_changed_at)
VALUES 
  ('rider-4', 'Farhan Akhtar', '+92 300 1234567', true, 'IDLE_WAITING', 0, 'Honda 125', NOW() - INTERVAL '35 minutes'),
  ('rider-1', 'Bilal Khan', '+92 321 4567890', true, 'IDLE_WAITING', 0, 'Yamaha YBR', NOW() - INTERVAL '15 minutes'),
  ('rider-2', 'Zubair Ahmed', '+92 333 9876543', true, 'BUSY_ON_TRIP', 2, 'Suzuki GS150', NOW() - INTERVAL '10 minutes'),
  ('rider-3', 'Hamza Tariq', '+92 312 3456789', false, 'OFFLINE', 0, 'Super Power 70', NOW() - INTERVAL '2 hours')
ON CONFLICT (rider_id) DO UPDATE SET
  name = EXCLUDED.name,
  phone = EXCLUDED.phone,
  is_online = EXCLUDED.is_online,
  duty_status = EXCLUDED.duty_status,
  active_orders_count = EXCLUDED.active_orders_count,
  updated_at = NOW();

-- 3. Enable Row Level Security (RLS) & Policies
ALTER TABLE public.rider_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'rider_profiles' AND policyname = 'Public access to rider profiles'
    ) THEN
        CREATE POLICY "Public access to rider profiles"
        ON public.rider_profiles FOR ALL
        USING (true) WITH CHECK (true);
    END IF;
END $$;

-- 4. Enable Supabase Realtime for public.rider_profiles with FULL replica identity
ALTER TABLE IF EXISTS public.rider_profiles REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'rider_profiles'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.rider_profiles;
    END IF;
END $$;

