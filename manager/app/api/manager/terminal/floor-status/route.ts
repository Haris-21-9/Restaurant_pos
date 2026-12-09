import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseServerClient();

    // Query active / open floor orders from Supabase
    const { data: orders, error } = await supabase
      .from('orders')
      .select('id, order_number, table_number, status, grand_total, order_items(id), created_at')
      .order('id', { ascending: false });

    if (error) {
      console.warn('[Manager Terminal API - Floor Status] Supabase query notice:', error.message);
    }

    const allOrders = orders || [];
    const now = Date.now();

    // Filter active floor orders
    const activeOrders = allOrders.filter((o) => {
      const s = (o.status || '').toLowerCase();
      return !['completed', 'delivered', 'cancelled', 'paid', 'void'].includes(s);
    });

    const displayOrders = activeOrders.length > 0 ? activeOrders : allOrders.slice(0, 10);

    const mappedFloorOrders = displayOrders.map((o) => {
      const createdAtMs = o.created_at ? new Date(o.created_at).getTime() : now;
      const elapsedMinutes = Math.max(0, Math.floor((now - createdAtMs) / 60000));
      const amount = Number(o.grand_total || 0);

      const itemsCount = Array.isArray(o.order_items) ? o.order_items.length : 1;

      let urgency: 'normal' | 'warning' | 'critical' = 'normal';
      if (elapsedMinutes >= 25) {
        urgency = 'critical';
      } else if (elapsedMinutes >= 15) {
        urgency = 'warning';
      }

      return {
        id: o.id,
        order_number: o.order_number || `#${o.id}`,
        table_number: o.table_number || 'Takeaway',
        status: o.status || 'in_progress',
        grand_total: amount,
        grand_total_formatted: `Rs. ${amount.toLocaleString()}`,
        items_count: itemsCount,
        elapsed_minutes: elapsedMinutes,
        urgency,
        created_at: o.created_at || null,
      };
    });

    return NextResponse.json(
      {
        status: 'success',
        active_orders_count: mappedFloorOrders.length,
        orders: mappedFloorOrders,
      },
      { headers: corsHeaders }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Floor status retrieval error';
    return NextResponse.json(
      {
        status: 'error',
        error: message,
        active_orders_count: 0,
        orders: [],
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

