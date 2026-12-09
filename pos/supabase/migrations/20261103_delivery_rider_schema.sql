-- ==============================================================================
-- Production Delivery Order Dispatch & Personal Rider Schema
-- Database: Supabase PostgreSQL
-- ==============================================================================

-- 1. Rider Profiles Table
CREATE TABLE IF NOT EXISTS public.rider_profiles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  vehicle_type VARCHAR(100) DEFAULT 'Motorbike',
  vehicle_plate VARCHAR(50),
  duty_status VARCHAR(50) DEFAULT 'IDLE_WAITING' CHECK (duty_status IN ('IDLE_WAITING', 'BUSY_ON_TRIP', 'OFFLINE')),
  idle_since TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  active_orders_count INTEGER DEFAULT 0,
  rating NUMERIC(3,2) DEFAULT 4.90,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index on duty_status and idle_since for fast auto-assign & availability sorting
CREATE INDEX IF NOT EXISTS idx_rider_profiles_duty_status ON public.rider_profiles (duty_status, idle_since ASC);

-- 2. Alter Orders Table to support full Delivery Dispatch fields
ALTER TABLE public.orders 
  ADD COLUMN IF NOT EXISTS ticket_id VARCHAR(50),
  ADD COLUMN IF NOT EXISTS order_type VARCHAR(50) DEFAULT 'DINE_IN',
  ADD COLUMN IF NOT EXISTS cashier_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS delivery_address TEXT,
  ADD COLUMN IF NOT EXISTS delivery_notes TEXT,
  ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10,2) DEFAULT 150.00,
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS kitchen_status VARCHAR(50) DEFAULT 'QUEUED',
  ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(50) DEFAULT 'PENDING_RIDER',
  ADD COLUMN IF NOT EXISTS assigned_rider_id INTEGER REFERENCES public.rider_profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rider_name VARCHAR(255);

-- Index on delivery_status for dispatch tracking
CREATE INDEX IF NOT EXISTS idx_orders_delivery_status ON public.orders (delivery_status, created_at DESC);

-- 3. Seed Realistic Personal Restaurant Delivery Riders
INSERT INTO public.rider_profiles (id, name, phone, vehicle_type, vehicle_plate, duty_status, idle_since, active_orders_count, rating)
VALUES
  (1, 'Farhan Ahmed', '+92 300 1234567', 'Honda 125 Motorbike', 'LE-24-9102', 'IDLE_WAITING', NOW() - INTERVAL '14 minutes', 0, 4.95),
  (2, 'Hamza Ali', '+92 321 9876543', 'Electric Scooter', 'LE-23-4411', 'IDLE_WAITING', NOW() - INTERVAL '35 minutes', 0, 4.88),
  (3, 'Bilal Tariq', '+92 333 4567890', 'Yamaha YBR 125', 'LE-22-8877', 'BUSY_ON_TRIP', NOW() - INTERVAL '4 minutes', 1, 4.92),
  (4, 'Usman Ghani', '+92 312 6549870', 'Suzuki GD 110', 'LE-21-3322', 'BUSY_ON_TRIP', NOW() - INTERVAL '2 minutes', 2, 4.75),
  (5, 'Tariq Mahmood', '+92 345 1122334', 'Delivery Van', 'LE-19-0099', 'OFFLINE', NULL, 0, 4.70)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  duty_status = EXCLUDED.duty_status,
  active_orders_count = EXCLUDED.active_orders_count;

-- 4. Enable RLS and public read/write policies for POS terminal
ALTER TABLE public.rider_profiles ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'rider_profiles' AND policyname = 'Allow public read access on rider_profiles'
  ) THEN
    CREATE POLICY "Allow public read access on rider_profiles" ON public.rider_profiles
      FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'rider_profiles' AND policyname = 'Allow public insert/update on rider_profiles'
  ) THEN
    CREATE POLICY "Allow public insert/update on rider_profiles" ON public.rider_profiles
      FOR ALL USING (true);
  END IF;
END $$;

