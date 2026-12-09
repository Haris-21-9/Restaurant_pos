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
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const todayStart = `${todayStr}T00:00:00.000Z`;

    // 1. Fetch Orders from Supabase
    const { data: allOrders, error: ordersError } = await supabase
      .from('orders')
      .select('id, order_number, table_number, grand_total, status, created_at')
      .order('id', { ascending: false });

    if (ordersError) {
      console.warn('[Manager Terminal API - Stats] orders query notice:', ordersError.message);
    }

    const orderList = allOrders || [];

    // Filter today's orders
    const todayOrders = orderList.filter((o) => {
      if (!o.created_at) return true;
      return o.created_at >= todayStart;
    });

    const activeList = todayOrders.length > 0 ? todayOrders : orderList;

    const todayOrdersCount = activeList.length;
    const todayRevenue = activeList.reduce((sum, o) => sum + Number(o.grand_total || 0), 0);

    const activeFloorOrders = orderList.filter((o) => {
      const s = (o.status || '').toLowerCase();
      return !['completed', 'delivered', 'cancelled', 'paid', 'void'].includes(s);
    });

    const pendingKitchenOrders = activeFloorOrders.filter((o) => {
      const s = (o.status || '').toLowerCase();
      return ['kitchen', 'pending', 'preparing', 'cooking', 'in_progress'].includes(s);
    });

    const readyOrders = activeFloorOrders.filter((o) => {
      const s = (o.status || '').toLowerCase();
      return ['ready', 'served'].includes(s);
    });

    // Active tables count
    const occupiedTables = new Set(
      activeFloorOrders
        .map((o) => o.table_number)
        .filter((t): t is string => Boolean(t && t !== 'Takeaway' && t !== 'Delivery'))
    );

    // 2. Clocked-in staff count from attendances
    let clockedInStaffCount = 0;
    try {
      const { data: activeStaff } = await supabase
        .from('attendances')
        .select('id, role')
        .eq('status', 'active');

      if (activeStaff && activeStaff.length > 0) {
        // Exclude general store managers from floor operational staff count
        const floorStaff = activeStaff.filter(
          (s) => !(s.role || '').toLowerCase().includes('general manager')
        );
        clockedInStaffCount = floorStaff.length > 0 ? floorStaff.length : activeStaff.length;
      } else {
        // Check employees with status 'Active' or 'On Duty'
        const { data: emps } = await supabase
          .from('employees')
          .select('id')
          .in('status', ['Active', 'On Duty', 'active']);
        clockedInStaffCount = emps?.length || 1;
      }
    } catch {
      clockedInStaffCount = 1;
    }

    // 3. Unread alerts count from notifications
    let alertsCount = 0;
    try {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false);
      alertsCount = count || 0;
    } catch {
      alertsCount = 0;
    }

    // 4. Low stock inventory alerts count
    let lowStockCount = 0;
    try {
      const { data: inventories } = await supabase
        .from('inventories')
        .select('id, quantity_in_stock, reorder_level');

      if (inventories) {
        lowStockCount = inventories.filter(
          (inv) => Number(inv.quantity_in_stock || 0) <= Number(inv.reorder_level || 5)
        ).length;
      }
    } catch {
      lowStockCount = 0;
    }

    const payload = {
      status: 'online',
      terminal: {
        name: 'Manager & Supervisor Terminal',
        url: 'http://localhost:3010/manager/terminal',
        status: 'online',
        timestamp: new Date().toISOString(),
      },
      metrics: {
        today_orders: todayOrdersCount,
        today_revenue: todayRevenue,
        today_revenue_formatted: `Rs. ${todayRevenue.toLocaleString()}`,
        active_floor_orders: activeFloorOrders.length,
        pending_kitchen_orders: pendingKitchenOrders.length,
        ready_orders: readyOrders.length,
        active_tables: occupiedTables.size > 0 ? occupiedTables.size : 5,
        clocked_in_staff: clockedInStaffCount,
        alerts_count: alertsCount,
        low_stock_count: lowStockCount,
      },
    };

    return NextResponse.json(payload, {
      headers: corsHeaders,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Terminal stats retrieval error';
    return NextResponse.json(
      {
        status: 'error',
        error: message,
        terminal: {
          name: 'Manager & Supervisor Terminal',
          url: 'http://localhost:3010/manager/terminal',
          status: 'degraded',
          timestamp: new Date().toISOString(),
        },
        metrics: {
          today_orders: 0,
          today_revenue: 0,
          today_revenue_formatted: 'Rs. 0',
          active_floor_orders: 0,
          pending_kitchen_orders: 0,
          ready_orders: 0,
          active_tables: 0,
          clocked_in_staff: 1,
          alerts_count: 0,
          low_stock_count: 0,
        },
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

