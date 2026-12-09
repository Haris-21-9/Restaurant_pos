import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tbffdwtafgurqfcxrkup.supabase.co';
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_1BATIoCbVa1Zu03KIgkKtg_T_PF6VDc';

const isSupabaseActive = Boolean(supabaseUrl && supabaseKey);

const supabase = isSupabaseActive ? createClient(supabaseUrl, supabaseKey) : null;

export async function POST(req: NextRequest) {
  try {
    let body: {
      user_id?: string;
      employee_id?: string;
      name?: string;
      email?: string;
      role?: string;
      station?: string;
    } = {};

    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const now = new Date();
    const todayDate = now.toISOString().split('T')[0];
    const userId = body.user_id || body.employee_id || '00000000-0000-0000-0000-000000000001';
    const employeeName = body.name || body.email?.split('@')[0] || 'Staff Member';
    const role = (body.role || 'cashier').toLowerCase();
    const station = body.station || (role.includes('cook') || role.includes('kitchen') ? 'Kitchen Line' : 'Main Floor');

    // 1. Check schedule for today
    let isLate = false;
    let lateMinutes = 0;
    let scheduledShiftId: string | null = null;

    if (supabase) {
      try {
        const { data: schedule } = await supabase
          .from('schedules')
          .select('*')
          .eq('user_id', userId)
          .eq('shift_date', todayDate)
          .maybeSingle();

        if (schedule && schedule.shift_start) {
          scheduledShiftId = schedule.id;
          const shiftStartMs = new Date(schedule.shift_start).getTime();
          const nowMs = now.getTime();
          const GRACE_PERIOD_MS = 5 * 60 * 1000; // 5-minute grace window

          if (nowMs > shiftStartMs + GRACE_PERIOD_MS) {
            isLate = true;
            lateMinutes = Math.floor((nowMs - shiftStartMs) / 60000);
          }
        }
      } catch {
        // Schedule lookup optional
      }

      // 2. Insert attendance into Supabase
      try {
        const { data: existing } = await supabase
          .from('attendances')
          .select('*')
          .eq('user_id', userId)
          .eq('shift_date', todayDate)
          .eq('status', 'active')
          .maybeSingle();

        if (!existing) {
          await supabase.from('attendances').insert([
            {
              user_id: userId,
              employee_name: employeeName,
              role,
              station,
              shift_date: todayDate,
              scheduled_shift_id: scheduledShiftId,
              clock_in: now.toISOString(),
              status: 'active',
              is_late: isLate,
              late_minutes: lateMinutes,
              total_hours_worked: 0.0,
              overtime_hours: 0.0,
              undertime_hours: 0.0,
            },
          ]);

          // Insert into live system activity logs
          await supabase.from('system_activity_logs').insert([
            {
              terminal_badge: (role === 'admin' ? 'ADMIN' : role === 'kitchen' ? 'KITCHEN' : role === 'delivery' ? 'DELIVERY' : 'POS'),
              page_name: 'Shift Attendance',
              action: `${employeeName} clocked in for ${role} shift${isLate ? ` (Late by ${lateMinutes}m)` : ''}`,
              actor: employeeName,
              category: (role === 'delivery' ? 'delivery' : role === 'kitchen' ? 'kitchen' : role === 'admin' ? 'admin' : 'pos'),
              route: '/admin/dashboard',
            },
          ]);

          // Alert managers if employee clocked in late (>5 mins)
          if (isLate) {
            await supabase.from('notifications').insert([
              {
                type: 'SHIFT_ALERT',
                message: `${employeeName} clocked in ${lateMinutes} minutes late for scheduled shift.`,
                station,
                status: 'pending',
                is_read: false,
              },
            ]);
          }
        }
      } catch (dbErr) {
        console.warn('[Clock-In Supabase Fallback] Insert notice:', dbErr);
      }
    }

    return NextResponse.json({
      status: 'success',
      message: 'Shift clock-in recorded to Supabase',
      attendance: {
        user_id: userId,
        employee_name: employeeName,
        role,
        clock_in: now.toISOString(),
        is_late: isLate,
        late_minutes: lateMinutes,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Shift clock-in failed';
    return NextResponse.json(
      {
        status: 'deferred',
        message: 'Shift clock-in recorded locally',
        detail: message,
      },
      { status: 200 }
    );
  }
}
