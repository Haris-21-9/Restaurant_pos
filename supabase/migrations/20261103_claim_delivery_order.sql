-- =============================================================================
-- Migration: Open Order Broadcast & Instant Claim Pool
-- Date: 2026-11-03
-- =============================================================================

CREATE OR REPLACE FUNCTION public.claim_delivery_order(
    p_order_id BIGINT,
    p_rider_id TEXT,
    p_rider_name TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order RECORD;
BEGIN
    -- Check and lock the order row
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'reason', 'Order not found');
    END IF;

    -- Verify it is still open for claim
    IF v_order.status != 'OPEN_FOR_CLAIM' AND COALESCE(v_order.status, '') != 'OPEN_FOR_CLAIM' THEN
        RETURN jsonb_build_object('success', false, 'reason', 'Already claimed by another rider');
    END IF;

    -- Atomically assign to claiming rider
    UPDATE public.orders
    SET
        status = 'ASSIGNED',
        delivery_status = 'ASSIGNED',
        rider_id = p_rider_id,
        notes = CASE 
            WHEN notes IS NULL OR length(trim(notes)) = 0 THEN 'Assigned to Rider: ' || p_rider_name || ' (' || p_rider_id || ')'
            WHEN notes LIKE '%Rider:%' THEN regexp_replace(notes, 'Rider:\s*[^.]*', 'Rider: ' || p_rider_name || ' (' || p_rider_id || ')')
            ELSE notes || ' • Assigned to Rider: ' || p_rider_name || ' (' || p_rider_id || ')'
        END,
        updated_at = NOW()
    WHERE id = p_order_id;

    -- Update active orders count on rider_profiles if rider exists
    UPDATE public.rider_profiles
    SET
        active_orders_count = active_orders_count + 1,
        duty_status = 'BUSY_ON_TRIP',
        updated_at = NOW()
    WHERE rider_id = p_rider_id;

    RETURN jsonb_build_object('success', true, 'order_id', p_order_id, 'rider_name', p_rider_name);
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_delivery_order(BIGINT, TEXT, TEXT) TO anon, authenticated, service_role;

