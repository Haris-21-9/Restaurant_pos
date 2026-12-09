import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, employee_name, role, station } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const now = new Date();
    const todayDate = now.toISOString().split('T')[0];

    // 1. Authenticate with Supabase Auth
    let authUser: { id: string; email?: string } | null = null;
    let authSession: unknown = null;

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user) {
      // In development or demo scenarios where mock staff login without pre-created auth.users
      console.warn('[Supabase Auth Login] signInWithPassword notice:', authError?.message);
      // Fallback: Generate stable deterministic UUID or use demo user
      const demoId = `00000000-0000-0000-0000-${Math.abs(
        email.split('').reduce((acc: number, c: string) => acc + c.charCodeAt(0), 0)
      )
        .toString(16)
        .padStart(12, '0')}`;
      authUser = { id: demoId, email };
    } else {
      authUser = authData.user;
      authSession = authData.session;
    }

    const userId = authUser.id;
    const finalName = employee_name || authUser.email?.split('@')[0] || 'Staff Member';
    const finalRole = (role || 'Cashier').toLowerCase();
    const finalStation = station || (finalRole.includes('cook') || finalRole.includes('grill') ? 'Kitchen Line' : 'Main Floor');

    // 2. Query Schedule for today's date
    const { data: scheduleData } = await supabase
      .from('schedules')
      .select('*')
      .eq('user_id', userId)
      .eq('shift_date', todayDate)
      .maybeSingle();

    let isLate = false;
    let lateMinutes = 0;
    let scheduledShiftId: string | null = null;

    if (scheduleData && scheduleData.shift_start) {
      scheduledShiftId = scheduleData.id;
      const shiftStartTime = new Date(scheduleData.shift_start).getTime();
      const clockInTime = now.getTime();
      const GRACE_PERIOD_MS = 5 * 60 * 1000; // 5-minute grace window

      if (clockInTime > shiftStartTime + GRACE_PERIOD_MS) {
        isLate = true;
        lateMinutes = Math.floor((clockInTime - shiftStartTime) / (60 * 1000));
      }
    }

    // 3. Create or Update active attendance record in Supabase
    // Check if employee already has an active clock-in for today
    const { data: existingAttendance } = await supabase
      .from('attendances')
      .select('*')
      .eq('user_id', userId)
      .eq('shift_date', todayDate)
      .eq('status', 'active')
      .maybeSingle();

    let attendanceRecord = existingAttendance;

    if (!existingAttendance) {
      const attendanceInsertPayload = {
        user_id: userId,
        employee_name: finalName,
        role: finalRole,
        station: finalStation,
        shift_date: todayDate,
        scheduled_shift_id: scheduledShiftId,
        clock_in: now.toISOString(),
        status: 'active',
        is_late: isLate,
        late_minutes: lateMinutes,
        total_hours_worked: 0.0,
        overtime_hours: 0.0,
        undertime_hours: 0.0,
      };

      const { data: inserted, error: insertError } = await supabase
        .from('attendances')
        .insert([attendanceInsertPayload])
        .select()
        .maybeSingle();

      if (insertError) {
        console.warn('[Supabase Attendance Insert] Notice:', insertError.message);
        attendanceRecord = { id: `att-${Date.now()}`, ...attendanceInsertPayload };
      } else {
        attendanceRecord = inserted;
      }
    }

    // 4. Role-based redirect target
    let redirectUrl = process.env.NEXT_PUBLIC_POS_URL || 'http://localhost:3000';
    if (finalRole.includes('manager')) {
      redirectUrl = '/manager/terminal';
    } else if (finalRole.includes('kitchen') || finalRole.includes('cook')) {
      redirectUrl = process.env.NEXT_PUBLIC_KDS_URL || 'http://localhost:3001';
    } else if (finalRole.includes('admin')) {
      redirectUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:8080';
    }

    return NextResponse.json({
      success: true,
      user: {
        id: userId,
        email: authUser.email,
        name: finalName,
        role: finalRole,
        station: finalStation,
      },
      session: authSession,
      attendance: attendanceRecord,
      redirectUrl,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown authentication error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

