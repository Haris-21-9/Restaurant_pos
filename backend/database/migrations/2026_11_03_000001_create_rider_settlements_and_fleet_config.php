<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared("
            CREATE TABLE IF NOT EXISTS public.rider_settlements (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                rider_id TEXT NOT NULL,
                rider_name TEXT NOT NULL,
                admin_id TEXT NOT NULL,
                cod_cash_collected NUMERIC(10,2) NOT NULL DEFAULT 0.00,
                payout_fees_paid NUMERIC(10,2) NOT NULL DEFAULT 0.00,
                net_amount_settled NUMERIC(10,2) NOT NULL DEFAULT 0.00,
                settlement_type TEXT NOT NULL CHECK (settlement_type IN ('SHIFT_CLOSE', 'MID_DAY_DROP')),
                notes TEXT,
                settled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );

            ALTER TABLE public.rider_settlements ENABLE ROW LEVEL SECURITY;

            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_policies 
                    WHERE tablename = 'rider_settlements' AND policyname = 'Allow all on rider_settlements'
                ) THEN
                    CREATE POLICY \"Allow all on rider_settlements\" ON public.rider_settlements FOR ALL USING (true) WITH CHECK (true);
                END IF;
            END $$;

            ALTER TABLE public.rider_profiles 
            ADD COLUMN IF NOT EXISTS vehicle_plate TEXT,
            ADD COLUMN IF NOT EXISTS max_active_orders INTEGER DEFAULT 3,
            ADD COLUMN IF NOT EXISTS payout_rate NUMERIC(10,2) DEFAULT 150.00,
            ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT TRUE,
            ADD COLUMN IF NOT EXISTS total_cod_held NUMERIC(10,2) DEFAULT 0.00,
            ADD COLUMN IF NOT EXISTS station_name TEXT DEFAULT 'Main Kitchen';

            CREATE TABLE IF NOT EXISTS public.fleet_settings (
                id SERIAL PRIMARY KEY,
                default_payout_per_delivery NUMERIC(10,2) NOT NULL DEFAULT 150.00,
                commission_type TEXT NOT NULL DEFAULT 'FIXED' CHECK (commission_type IN ('FIXED', 'PERCENTAGE')),
                commission_rate NUMERIC(10,2) NOT NULL DEFAULT 150.00,
                max_concurrent_deliveries INTEGER NOT NULL DEFAULT 3,
                auto_assign_enabled BOOLEAN NOT NULL DEFAULT FALSE,
                currency_code TEXT NOT NULL DEFAULT 'PKR',
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );

            ALTER TABLE public.fleet_settings ENABLE ROW LEVEL SECURITY;

            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_policies 
                    WHERE tablename = 'fleet_settings' AND policyname = 'Allow all on fleet_settings'
                ) THEN
                    CREATE POLICY \"Allow all on fleet_settings\" ON public.fleet_settings FOR ALL USING (true) WITH CHECK (true);
                END IF;
            END $$;

            INSERT INTO public.fleet_settings (id, default_payout_per_delivery, commission_type, commission_rate, max_concurrent_deliveries)
            VALUES (1, 150.00, 'FIXED', 150.00, 3)
            ON CONFLICT (id) DO NOTHING;
        ");
    }

    public function down(): void
    {
    }
};
