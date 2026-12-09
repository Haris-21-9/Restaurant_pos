import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const filterStatus = searchParams.get('status'); // 'active' | 'completed' | 'all'
    const queryDate = searchParams.get('date') || new Date().toISOString().split('T')[0];

    const supabase = getSupabaseServerClient();
    let query = supabase
      .from('attendances')
      .select('*')
      .eq('shift_date', queryDate)
      .order('clock_in', { ascending: false });

    if (filterStatus && filterStatus !== 'all') {
      query = query.eq('status', filterStatus);
    }

    const { data, error } = await query;

    if (error) {
      console.warn('[Manager Attendance API] Supabase query notice:', error.message);
    }

    const now = Date.now();
    const rawList = data && data.length > 0 ? data : [];

    // Format records with live elapsed duration string
    const formattedAttendances = rawList.map((item) => {
      const clockInMs = new Date(item.clock_in).getTime();
      const clockOutMs = item.clock_out ? new Date(item.clock_out).getTime() : now;
      const elapsedSec = Math.max(0, Math.floor((clockOutMs - clockInMs) / 1000));
      const hours = Math.floor(elapsedSec / 3600);
      const minutes = Math.floor((elapsedSec % 3600) / 60);

      return {
        id: item.id,
        user_id: item.user_id,
        employee_name: item.employee_name,
        role: item.role,
        station: item.station || 'Main Floor',
        shift_date: item.shift_date,
        clock_in: item.clock_in,
        clock_out: item.clock_out,
        status: item.status,
        is_late: Boolean(item.is_late),
        late_minutes: Number(item.late_minutes || 0),
        total_hours_worked: Number(item.total_hours_worked || 0),
        overtime_hours: Number(item.overtime_hours || 0),
        undertime_hours: Number(item.undertime_hours || 0),
        elapsedDurationFormatted: `${hours}h ${minutes}m`,
      };
    });

    return NextResponse.json({
      success: true,
      shift_date: queryDate,
      total_count: formattedAttendances.length,
      active_count: formattedAttendances.filter((a) => a.status === 'active').length,
      attendances: formattedAttendances,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown attendance fetch error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

