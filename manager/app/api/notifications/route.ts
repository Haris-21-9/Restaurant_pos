import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get('unread') === 'true' || searchParams.get('is_read') === 'false';
    const category = searchParams.get('category');

    // 1. Try Laravel backend first if connected
    const backendBase = (
      process.env.NEXT_PUBLIC_BACKEND_URL &&
      (!process.env.VERCEL || !process.env.NEXT_PUBLIC_BACKEND_URL.includes('127.0.0.1'))
        ? process.env.NEXT_PUBLIC_BACKEND_URL
        : process.env.VERCEL
          ? 'https://restaurant-backend-iota.vercel.app'
          : 'http://127.0.0.1:8000'
    ).replace(/\/+$/, '');
    try {
      const backendRes = await fetch(`${backendBase}/api/notifications`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(1000),
      });
      if (backendRes.ok) {
        const data = await backendRes.json();
        const list = Array.isArray(data.notifications) ? data.notifications : Array.isArray(data) ? data : [];
        const unread = list.filter((n: any) => !n.is_read && n.status !== 'resolved').length;
        return NextResponse.json({
          success: true,
          unread_count: unread,
          notifications: unreadOnly ? list.filter((n: any) => !n.is_read && n.status !== 'resolved') : list,
        });
      }
    } catch {
      // Backend unavailable; continue to Supabase
    }

    // 2. Query Supabase
    const supabase = getSupabaseServerClient();
    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (unreadOnly) {
      query = query.eq('is_read', false);
    }

    if (category && category !== 'all') {
      query = query.or(`category.eq.${category},type.ilike.%${category}%`);
    }

    const { data, error } = await query.limit(50);

    if (error) {
      console.warn('[Notifications API] Supabase query notice:', error.message);
      return NextResponse.json({
        success: true,
        unread_count: 0,
        notifications: [],
        notice: error.message,
      });
    }

    const notifs = Array.isArray(data) ? data : [];
    // Filter for manager-relevant events: target_role IN ('MANAGER', 'ALL') or null
    const managerNotifs = notifs.filter((n: any) => {
      const role = String(n.target_role || 'MANAGER').toUpperCase();
      return role === 'MANAGER' || role === 'ALL';
    });

    const unreadCount = managerNotifs.filter((n: any) => !n.is_read && n.status !== 'resolved').length;

    return NextResponse.json({
      success: true,
      unread_count: unreadCount,
      notifications: managerNotifs,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown notification error';
    return NextResponse.json({
      success: true,
      unread_count: 0,
      notifications: [],
      error: message,
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = getSupabaseServerClient();

    const insertPayload = {
      origin_terminal: body.origin_terminal || 'SYSTEM',
      target_role: body.target_role || 'MANAGER',
      category: body.category || body.type || 'OPERATIONAL_ALERT',
      type: body.category || body.type || 'OPERATIONAL_ALERT',
      title: body.title || 'Operational Notification',
      message: body.message || 'Operational Alert',
      reference_id: body.reference_id || body.ticket_id || null,
      employee_name: body.employee_name || null,
      is_urgent: Boolean(body.is_urgent || false),
      station: body.station || 'Main Station',
      table_number: body.table_number || body.tableNumber || null,
      ticket_id: body.ticket_id || body.ticketId || null,
      is_read: false,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    let { data, error } = await supabase
      .from('notifications')
      .insert([insertPayload])
      .select()
      .maybeSingle();

    if (error) {
      // Fallback for minimal legacy schema
      const legacyPayload = {
        type: insertPayload.category,
        message: insertPayload.message,
        station: insertPayload.station,
        table_number: insertPayload.table_number,
        ticket_id: insertPayload.ticket_id,
        is_read: false,
        status: 'pending',
        created_at: insertPayload.created_at,
      };

      const fallback = await supabase
        .from('notifications')
        .insert([legacyPayload])
        .select()
        .maybeSingle();

      if (!fallback.error) {
        data = fallback.data;
        error = null;
      }
    }

    return NextResponse.json({
      success: true,
      notification: data || { id: `notif-${Date.now()}`, ...insertPayload },
      error: error?.message,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to create notification';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    let body: { resolved_by?: string } = {};
    try {
      body = await request.json();
    } catch {
      // Body is optional
    }

    const supabase = getSupabaseServerClient();
    const resolvedAt = new Date().toISOString();

    const updatePayload: Record<string, unknown> = {
      is_read: true,
      status: 'resolved',
      resolved_at: resolvedAt,
    };

    if (body.resolved_by) {
      updatePayload.resolved_by = body.resolved_by;
    }

    // Update all unread notifications in Supabase
    let { data, error } = await supabase
      .from('notifications')
      .update(updatePayload)
      .eq('is_read', false)
      .select();

    if (error) {
      // Fallback: update only is_read if schema doesn't have status/resolved_at columns
      const fallback = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('is_read', false)
        .select();

      if (!fallback.error) {
        data = fallback.data;
        error = null;
      }
    }

    // Also notify Laravel backend if connected
    const backendBase = (
      process.env.NEXT_PUBLIC_BACKEND_URL &&
      (!process.env.VERCEL || !process.env.NEXT_PUBLIC_BACKEND_URL.includes('127.0.0.1'))
        ? process.env.NEXT_PUBLIC_BACKEND_URL
        : process.env.VERCEL
          ? 'https://restaurant-backend-iota.vercel.app'
          : 'http://127.0.0.1:8000'
    ).replace(/\/+$/, '');
    try {
      await fetch(`${backendBase}/api/notifications/read-all`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: AbortSignal.timeout(1000),
      });
    } catch {
      // Ignore backend offline
    }

    return NextResponse.json({
      success: true,
      message: 'All notifications marked as resolved',
      count: data?.length || 0,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to resolve all notifications';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
