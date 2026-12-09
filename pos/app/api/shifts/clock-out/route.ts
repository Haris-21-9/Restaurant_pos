import { NextRequest, NextResponse } from 'next/server';
import { checkLaravelOnline, getLaravelApiBase, addInMemoryShift, supabase } from '@/lib/serverDb';

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));

  if (await checkLaravelOnline()) {
    try {
      const authHeader = request.headers.get('authorization') || '';
      const res = await fetch(`${getLaravelApiBase()}/shifts/clock-out`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  const nowIso = new Date().toISOString();
  const empId = body.employee_id || body.user_id;
  const empEmail = body.cashier_email || body.email;
  const empName = body.cashier_name || body.name;

  // Always sync status directly to Supabase so employee status never gets stuck as 'On Duty'
  if (supabase) {
    try {
      if (empId) {
        await supabase.from('employees').update({ status: 'Off Duty' }).eq('id', empId);
        await supabase.from('shift_logs').update({ clock_out: nowIso, duration_minutes: body.duration_minutes || 240 }).eq('user_id', empId).is('clock_out', null);
        await supabase.from('employee_shifts').update({ clock_out: nowIso, status: 'completed' }).eq('employee_id', empId).is('clock_out', null);
        await supabase.from('attendances').update({ sign_out_time: nowIso, status: 'completed' }).eq('user_id', empId).is('sign_out_time', null);
      }
      if (empEmail) {
        await supabase.from('employees').update({ status: 'Off Duty' }).eq('email', empEmail);
      }
      if (empName && empName.toLowerCase() !== 'cashier') {
        await supabase.from('employees').update({ status: 'Off Duty' }).eq('name', empName);
      }
      if (empId || empName) {
        let sessQuery = supabase.from('pos_register_sessions').update({ status: 'CLOSED', closed_at: nowIso }).eq('status', 'OPEN');
        if (empId) sessQuery = sessQuery.eq('cashier_id', String(empId));
        await sessQuery;
      }
    } catch (syncErr) {
      console.warn('[Clock-Out] Direct Supabase sync error:', syncErr);
    }
  }

  const shift = {
    id: body.shift_id || `shift-${Date.now()}`,
    employee_id: empId || 1,
    cashier_name: empName,
    cashier_email: empEmail,
    clock_in: body.clock_in,
    clock_out: nowIso,
    total_hours: body.total_hours || 0,
    orders_count: body.orders_count || 0,
    revenue: body.revenue || 0,
    status: 'completed',
  };

  if (supabase) {
    try {
      await supabase.from('shifts').insert(shift);
    } catch {
      // fallback
    }
  }

  addInMemoryShift(shift);

  return NextResponse.json(shift);
}
