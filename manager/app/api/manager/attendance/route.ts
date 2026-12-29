import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

function getBackendBaseUrl(): string {
  const envBackend =
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/api\/?$/, '') ||
    process.env.NEXT_PUBLIC_BACKEND_API_URL?.replace(/\/api\/?$/, '');

  if (
    envBackend &&
    (!process.env.VERCEL || (!envBackend.includes('127.0.0.1') && !envBackend.includes('localhost')))
  ) {
    return envBackend.replace(/\/+$/, '');
  }

  return process.env.VERCEL
    ? 'https://restaurant-backend-iota.vercel.app'
    : 'http://127.0.0.1:8000';
}

function formatTime12h(isoOrDateStr?: string | null): string | null {
  if (!isoOrDateStr) return null;
  const d = new Date(isoOrDateStr);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id') || searchParams.get('employee_id');
    const mode = searchParams.get('mode'); // 'summary'
    const filterStatus = searchParams.get('status'); // 'active' | 'completed' | 'all'
    const queryDate = searchParams.get('date') || new Date().toISOString().split('T')[0];
    const nowDate = new Date();
    const month = Number(searchParams.get('month') || nowDate.getMonth() + 1);
    const year = Number(searchParams.get('year') || nowDate.getFullYear());

    const backendBase = getBackendBaseUrl();

    // 1. Individual Employee Monthly Attendance Sheet
    if (userId) {
      try {
        const res = await fetch(
          `${backendBase}/api/attendance/employee/${encodeURIComponent(userId)}?month=${month}&year=${year}`,
          {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: AbortSignal.timeout(5000),
          }
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.success) {
            return NextResponse.json(data);
          }
        }
      } catch {
        // Fallback to Supabase below
      }

      // Supabase direct fallback for individual employee monthly sheet
      try {
        const supabase = getSupabaseServerClient();
        const padMonth = String(month).padStart(2, '0');
        const monthStart = `${year}-${padMonth}-01`;
        const daysInMonth = new Date(year, month, 0).getDate();
        const monthEnd = `${year}-${padMonth}-${String(daysInMonth).padStart(2, '0')}`;

        const [{ data: empRow }, { data: shiftRows }, { data: attRows }] = await Promise.all([
          supabase.from('employees').select('*').eq('id', userId).maybeSingle(),
          supabase
            .from('employee_shifts')
            .select('*')
            .eq('employee_id', userId)
            .gte('clock_in', `${monthStart}T00:00:00`)
            .lte('clock_in', `${monthEnd}T23:59:59`)
            .order('clock_in', { ascending: false }),
          supabase
            .from('attendances')
            .select('*')
            .eq('employee_id', userId)
            .gte('date', monthStart)
            .lte('date', monthEnd)
            .order('date', { ascending: false }),
        ]);

        const mergedMap: Record<string, any> = {};

        (attRows || []).forEach((att: any) => {
          const dStr = String(att.date || '').slice(0, 10);
          if (!dStr) return;
          const isActiveNow = Boolean(att.sign_in_time && !att.sign_out_time);
          const workedHrs = isActiveNow
            ? Number((Math.max(0, Date.now() - new Date(att.sign_in_time).getTime()) / 3600000).toFixed(2))
            : Number(att.total_worked_hours || 0);

          mergedMap[dStr] = {
            id: `att-${att.id}`,
            date: dStr,
            day_name: new Date(`${dStr}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' }),
            scheduled_start_time: att.scheduled_start_time || '09:00:00',
            scheduled_end_time: att.scheduled_end_time || '17:00:00',
            sign_in_time: formatTime12h(att.sign_in_time),
            sign_out_time: att.sign_out_time ? formatTime12h(att.sign_out_time) : att.sign_in_time ? 'Active On Floor' : null,
            sign_in_iso: att.sign_in_time || null,
            sign_out_iso: att.sign_out_time || null,
            status: att.status || 'Present',
            total_worked_hours: workedHrs,
            leave_hours: Number(att.leave_hours || 0),
            notes: att.notes || null,
            is_active_now: isActiveNow,
            source: 'attendance',
          };
        });

        (shiftRows || []).forEach((s: any) => {
          const dStr = String(s.clock_in || '').slice(0, 10);
          if (!dStr || mergedMap[dStr]) return;
          const isActiveNow = !s.clock_out;
          const workedHrs = isActiveNow
            ? Number((Math.max(0, Date.now() - new Date(s.clock_in).getTime()) / 3600000).toFixed(2))
            : Number(s.total_hours || 0);

          let status = 'Present';
          if (isActiveNow) status = empRow?.status === 'On Break' ? 'On Break' : 'Active';
          else if (s.status === 'half_day' || s.status === 'few_hours') status = 'Half Day';
          else if (s.status === 'late') status = 'Late';

          mergedMap[dStr] = {
            id: `shift-${s.id}`,
            date: dStr,
            day_name: new Date(`${dStr}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' }),
            scheduled_start_time: '09:00:00',
            scheduled_end_time: '17:00:00',
            sign_in_time: formatTime12h(s.clock_in),
            sign_out_time: s.clock_out ? formatTime12h(s.clock_out) : 'Active On Floor',
            sign_in_iso: s.clock_in || null,
            sign_out_iso: s.clock_out || null,
            status,
            total_worked_hours: workedHrs,
            leave_hours: status === 'Half Day' ? Math.max(0, Number((8 - workedHrs).toFixed(2))) : 0,
            notes: 'Operational POS / Floor Shift',
            is_active_now: isActiveNow,
            source: 'employee_shift',
          };
        });

        const records = Object.values(mergedMap).sort((a, b) => b.date.localeCompare(a.date));
        let present = 0;
        let late = 0;
        let halfDay = 0;
        let fullLeave = 0;
        let absent = 0;
        let totalWorked = 0;
        let totalLeave = 0;

        records.forEach((r) => {
          totalWorked += Number(r.total_worked_hours || 0);
          totalLeave += Number(r.leave_hours || 0);
          if (r.status === 'Late') late++;
          else if (r.status === 'Half Day') halfDay++;
          else if (r.status === 'Full Day Leave' || r.status === 'Absent') absent++;
          else present++;
        });

        const evalTotal = present + late;
        const safeEmployee = empRow ? { ...empRow } : { id: userId };
        if ('password' in safeEmployee) {
          delete safeEmployee.password;
        }
        return NextResponse.json({
          success: true,
          employee: safeEmployee,
          period: {
            month,
            month_name: new Date(year, month - 1, 1).toLocaleString('en-US', { month: 'long' }),
            year,
          },
          summary: {
            total_recorded_days: records.length,
            present_days: present,
            late_days: late,
            half_day_leaves: halfDay,
            full_day_leaves: fullLeave,
            absent_days: absent,
            total_worked_hours: Number(totalWorked.toFixed(2)),
            total_leave_hours: Number(totalLeave.toFixed(2)),
            punctuality_rate: evalTotal > 0 ? Number(((present / evalTotal) * 100).toFixed(1)) : 100,
            attendance_rate:
              records.length > 0
                ? Number((((present + late + halfDay * 0.5) / records.length) * 100).toFixed(1))
                : 0,
          },
          records,
        });
      } catch (err) {
        console.warn('[Manager Attendance API] Employee fallback error:', err);
      }
    }

    // 2. Manager Overview Summary + Weekly Coverage Chart
    if (mode === 'summary') {
      try {
        const res = await fetch(
          `${backendBase}/api/manager/attendance-summary?date=${encodeURIComponent(queryDate)}`,
          {
            headers: { Accept: 'application/json' },
            cache: 'no-store',
            signal: AbortSignal.timeout(5000),
          }
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.success) {
            return NextResponse.json(data);
          }
        }
      } catch {
        // Fallback below
      }
    }

    // 3. Daily Roster / Active Floor Feed (used by LiveStaffRosterWidget & active count)
    try {
      const res = await fetch(`${backendBase}/api/attendance`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = await res.json();
        const records = Array.isArray(data?.records) ? data.records : [];
        const filtered = records.filter((r: any) => {
          if (filterStatus === 'active') return Boolean(r.is_active_now);
          if (filterStatus === 'completed') return !r.is_active_now;
          return true;
        });

        const formattedAttendances = filtered.map((r: any) => {
          const hrs = Number(r.total_hours || 0);
          const wholeHrs = Math.floor(hrs);
          const mins = Math.round((hrs - wholeHrs) * 60);
          return {
            id: String(r.id),
            user_id: String(r.employee_id),
            employee_name: r.name || 'Staff Member',
            role: r.role || 'Staff',
            station: r.department || 'Main Floor',
            shift_date: r.date,
            clock_in: r.clock_in,
            clock_out: r.clock_out === 'Active' ? null : r.clock_out,
            status: r.is_active_now ? 'active' : 'completed',
            is_late: r.attendance_status === 'late',
            late_minutes: 0,
            total_hours_worked: hrs,
            overtime_hours: hrs > 9 ? Number((hrs - 9).toFixed(2)) : 0,
            undertime_hours: !r.is_active_now && hrs < 8 ? Number((8 - hrs).toFixed(2)) : 0,
            elapsedDurationFormatted: `${wholeHrs}h ${mins}m`,
          };
        });

        return NextResponse.json({
          success: true,
          shift_date: queryDate,
          total_count: formattedAttendances.length,
          active_count: formattedAttendances.filter((a: any) => a.status === 'active').length,
          attendances: formattedAttendances,
        });
      }
    } catch {
      // Fallback to Supabase below
    }

    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase
      .from('employee_shifts')
      .select('*, employee:employees(*)')
      .order('clock_in', { ascending: false })
      .limit(50);

    if (error) {
      console.warn('[Manager Attendance API] Supabase query notice:', error.message);
    }

    const now = Date.now();
    const rawList = (data || []).filter((item: any) => {
      if (filterStatus === 'active') return !item.clock_out;
      if (filterStatus === 'completed') return Boolean(item.clock_out);
      return true;
    });

    const formattedAttendances = rawList.map((item: any) => {
      const clockInMs = new Date(item.clock_in).getTime();
      const clockOutMs = item.clock_out ? new Date(item.clock_out).getTime() : now;
      const elapsedSec = Math.max(0, Math.floor((clockOutMs - clockInMs) / 1000));
      const hours = Math.floor(elapsedSec / 3600);
      const minutes = Math.floor((elapsedSec % 3600) / 60);

      return {
        id: String(item.id),
        user_id: String(item.employee_id),
        employee_name: item.employee?.name || 'Staff Member',
        role: item.employee?.role || 'Staff',
        station: item.employee?.department || 'Main Floor',
        shift_date: String(item.clock_in || '').slice(0, 10),
        clock_in: item.clock_in,
        clock_out: item.clock_out,
        status: item.clock_out ? 'completed' : 'active',
        is_late: item.status === 'late',
        late_minutes: 0,
        total_hours_worked: Number(item.total_hours || 0),
        overtime_hours: 0,
        undertime_hours: 0,
        elapsedDurationFormatted: `${hours}h ${minutes}m`,
      };
    });

    return NextResponse.json({
      success: true,
      shift_date: queryDate,
      total_count: formattedAttendances.length,
      active_count: formattedAttendances.filter((a: any) => a.status === 'active').length,
      attendances: formattedAttendances,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown attendance fetch error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = String(body.action || '').trim();
    const employeeId = body.employee_id ?? body.user_id;
    const backendBase = getBackendBaseUrl();

    if (!employeeId) {
      return NextResponse.json({ success: false, message: 'employee_id is required' }, { status: 422 });
    }

    let endpoint = '';
    if (action === 'clock-in') endpoint = `${backendBase}/api/shifts/clock-in`;
    else if (action === 'clock-out') endpoint = `${backendBase}/api/shifts/clock-out`;
    else if (action === 'toggle-break') endpoint = `${backendBase}/api/attendance/toggle-break`;
    else if (action === 'record-leave') endpoint = `${backendBase}/api/attendance/record-leave`;
    else {
      return NextResponse.json({ success: false, message: `Unsupported action: ${action}` }, { status: 400 });
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(6000),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return NextResponse.json({ success: true, ...data }, { status: res.status });
      }
    } catch {
      // Fallback to direct Supabase update below
    }

    // Direct Supabase fallback when backend is unreachable
    const supabase = getSupabaseServerClient();
    if (action === 'clock-in') {
      await supabase.from('employees').update({ status: 'On Duty' }).eq('id', employeeId);
      const nowIso = new Date().toISOString();
      await supabase.from('employee_shifts').insert({
        employee_id: Number(employeeId),
        clock_in: nowIso,
        status: 'active',
      });
      return NextResponse.json({
        success: true,
        clock_in_time: formatTime12h(nowIso),
        is_late: false,
      });
    }

    if (action === 'clock-out') {
      await supabase.from('employees').update({ status: 'Off Duty' }).eq('id', employeeId);
      const nowIso = new Date().toISOString();
      const { data: openShift } = await supabase
        .from('employee_shifts')
        .select('*')
        .eq('employee_id', employeeId)
        .is('clock_out', null)
        .order('clock_in', { ascending: false })
        .limit(1)
        .maybeSingle();

      let totalHours = 0;
      if (openShift) {
        totalHours = Number(
          Math.max(0.01, (Date.now() - new Date(openShift.clock_in).getTime()) / 3600000).toFixed(2)
        );
        await supabase
          .from('employee_shifts')
          .update({ clock_out: nowIso, total_hours: totalHours, status: totalHours < 5 ? 'half_day' : 'present' })
          .eq('id', openShift.id);
      }

      return NextResponse.json({
        success: true,
        total_hours: totalHours,
        condition_label: totalHours < 5 ? 'Half Day' : 'Shift Concluded',
      });
    }

    if (action === 'toggle-break') {
      const nextStatus = body.status || 'On Break';
      await supabase.from('employees').update({ status: nextStatus }).eq('id', employeeId);
      return NextResponse.json({
        success: true,
        status: nextStatus,
        is_break: String(nextStatus).toLowerCase().includes('break'),
      });
    }

    if (action === 'record-leave') {
      const targetDate = String(body.date || new Date().toISOString().slice(0, 10));
      const rawStatus = String(body.status || 'Absent');
      const normalizedStatus = rawStatus === 'Full Day Leave' ? 'Absent' : rawStatus;
      let workedHrs = normalizedStatus === 'Present' || normalizedStatus === 'Late' ? 8 : normalizedStatus === 'Half Day' ? 4 : 0;
      const isAbsent = normalizedStatus === 'Absent';
      const signInIso = !isAbsent && body.sign_in_time ? new Date(`${targetDate}T${body.sign_in_time}`).toISOString() : null;
      const signOutIso = !isAbsent && body.sign_out_time ? new Date(`${targetDate}T${body.sign_out_time}`).toISOString() : null;
      if (signInIso && signOutIso) {
        const diff = (new Date(signOutIso).getTime() - new Date(signInIso).getTime()) / 3600000;
        if (diff > 0) workedHrs = Number(diff.toFixed(2));
      }
      const leaveHours = body.leave_hours ?? (isAbsent ? 8 : normalizedStatus === 'Half Day' ? Math.max(0, 8 - workedHrs) : 0);

      const payloadRow = {
        employee_id: Number(employeeId),
        date: targetDate,
        status: normalizedStatus,
        leave_hours: leaveHours,
        total_worked_hours: workedHrs,
        sign_in_time: signInIso,
        sign_out_time: signOutIso,
        notes: body.notes || `Updated by Manager (${normalizedStatus})`,
      };

      const { data: existingRow } = await supabase
        .from('attendances')
        .select('id')
        .eq('employee_id', Number(employeeId))
        .eq('date', targetDate)
        .maybeSingle();

      if (existingRow?.id) {
        await supabase.from('attendances').update(payloadRow).eq('id', existingRow.id);
      } else {
        await supabase.from('attendances').insert(payloadRow);
      }

      return NextResponse.json({
        success: true,
        message: `Marked ${targetDate} as ${normalizedStatus}`,
      });
    }

    return NextResponse.json({ success: false, message: 'Failed to process attendance action' }, { status: 500 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Attendance action failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
