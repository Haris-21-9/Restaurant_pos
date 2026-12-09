-- Migration: Ensure Recipes & Raw Ingredients support across Inventory, Products and POS terminals

-- 1. Add is_raw_ingredient flag to products table
ALTER TABLE IF EXISTS public.products 
ADD COLUMN IF NOT EXISTS is_raw_ingredient BOOLEAN DEFAULT FALSE;

-- 2. Create recipes table if not already created
CREATE TABLE IF NOT EXISTS public.recipes (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    raw_ingredient_id BIGINT REFERENCES public.inventories(id) ON DELETE CASCADE,
    quantity_used NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
    unit VARCHAR(50) NOT NULL DEFAULT 'portions',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on recipes
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'recipes' AND policyname = 'recipes_all_access'
    ) THEN
        CREATE POLICY recipes_all_access ON public.recipes
            FOR ALL
            USING (true)
            WITH CHECK (true);
    END IF;
END $$;

-- 3. Add to Supabase Realtime publication
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND tablename = 'recipes'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.recipes;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND tablename = 'inventories'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.inventories;
        END IF;
    END IF;
END $$;

