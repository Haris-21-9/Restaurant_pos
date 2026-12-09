import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServerClient } from '@/lib/supabaseServer';

export async function POST(request: NextRequest) {
  try {
    let body: { user_id?: string; attendance_id?: string } = {};
    try {
      body = await request.json();
    } catch {
      // Body may be empty
    }

    const supabase = getSupabaseServerClient();
    const now = new Date();
    const clockOutTime = now.getTime();

    let attendanceToClose: {
      id: string;
      clock_in: string;
      scheduled_shift_id?: string | null;
    } | null = null;

    if (body.attendance_id) {
      const { data } = await supabase
        .from('attendances')
        .select('*')
        .eq('id', body.attendance_id)
        .maybeSingle();
      attendanceToClose = data;
    } else if (body.user_id) {
      const { data } = await supabase
        .from('attendances')
        .select('*')
        .eq('user_id', body.user_id)
        .eq('status', 'active')
        .order('clock_in', { ascending: false })
        .limit(1)
        .maybeSingle();
      attendanceToClose = data;
    } else {
      // If no ID is passed, check authenticated user session
      const { data: userData } = await supabase.auth.getUser();
      if (userData?.user) {
        const { data } = await supabase
          .from('attendances')
          .select('*')
          .eq('user_id', userData.user.id)
          .eq('status', 'active')
          .order('clock_in', { ascending: false })
          .limit(1)
          .maybeSingle();
        attendanceToClose = data;
      }
    }

    let summary = null;

    if (attendanceToClose) {
      const clockInTime = new Date(attendanceToClose.clock_in).getTime();
      const totalHoursWorked = Math.max(
        0.01,
        Number(((clockOutTime - clockInTime) / (1000 * 60 * 60)).toFixed(2))
      );

      let scheduledHours = 8.00;
      if (attendanceToClose.scheduled_shift_id) {
        const { data: sched } = await supabase
          .from('schedules')
          .select('scheduled_hours')
          .eq('id', attendanceToClose.scheduled_shift_id)
          .maybeSingle();
        if (sched?.scheduled_hours) {
          scheduledHours = Number(sched.scheduled_hours);
        }
      }

      let overtimeHours = 0.00;
      let undertimeHours = 0.00;

      if (totalHoursWorked > scheduledHours) {
        overtimeHours = Number((totalHoursWorked - scheduledHours).toFixed(2));
      } else {
        undertimeHours = Number((scheduledHours - totalHoursWorked).toFixed(2));
      }

      const updatePayload = {
        clock_out: now.toISOString(),
        total_hours_worked: totalHoursWorked,
        overtime_hours: overtimeHours,
        undertime_hours: undertimeHours,
        status: 'completed',
        updated_at: now.toISOString(),
      };

      const { data: updatedRecord, error: updateError } = await supabase
        .from('attendances')
        .update(updatePayload)
        .eq('id', attendanceToClose.id)
        .select()
        .maybeSingle();

      if (updateError) {
        console.warn('[Supabase Attendance Logout Update] Notice:', updateError.message);
      }

      summary = updatedRecord || { id: attendanceToClose.id, ...updatePayload };
    }

    // Sign out Supabase auth session
    await supabase.auth.signOut().catch(() => {});

    return NextResponse.json({
      success: true,
      message: 'Clock-out recorded and employee signed out successfully.',
      attendanceSummary: summary,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown logout error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

