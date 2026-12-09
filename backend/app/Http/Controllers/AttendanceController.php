<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    /**
     * Helper: Parse shift start & end times from string (e.g., "10:00 AM - 06:00 PM").
     */
    private function parseShiftTimings(?string $timingStr): array
    {
        $defaultStart = '09:00:00';
        $defaultEnd   = '17:00:00';

        if (!$timingStr) {
            return [$defaultStart, $defaultEnd, 8.0];
        }

        $parts = explode('-', $timingStr);
        if (count($parts) === 2) {
            try {
                $start = Carbon::parse(trim($parts[0]))->format('H:i:s');
                $end   = Carbon::parse(trim($parts[1]))->format('H:i:s');
                
                $startObj = Carbon::parse("2026-01-01 {$start}");
                $endObj   = Carbon::parse("2026-01-01 {$end}");
                if ($endObj->lessThanOrEqualTo($startObj)) {
                    $endObj->addDay();
                }
                $duration = round($startObj->diffInMinutes($endObj) / 60, 2);

                return [$start, $end, $duration > 0 ? $duration : 8.0];
            } catch (\Exception $e) {
                // fallback
            }
        }

        return [$defaultStart, $defaultEnd, 8.0];
    }

    /**
     * Helper: Resolve Employee and/or User from request parameters.
     */
    private function resolveEmployeeAndUser(Request $request): array
    {
        $employee = null;
        $user     = null;

        if ($request->filled('employee_id')) {
            $employee = Employee::find($request->employee_id);
            if ($employee && $employee->email) {
                $user = User::where('email', $employee->email)->first();
            }
        }

        if (!$user && $request->filled('user_id')) {
            $user = User::find($request->user_id);
            if (!$employee && $user && $user->email) {
                $employee = Employee::where('email', $user->email)->first();
            }
        }

        if (!$user && !$employee && $request->user()) {
            $user = $request->user();
            if ($user->email) {
                $employee = Employee::where('email', $user->email)->first();
            }
        }

        return [$employee, $user];
    }

    /**
     * STEP 2.1: POST /api/attendance/sign-in
     * Records exact sign-in timestamp, compares with scheduled_start_time, flags 'Present' or 'Late'.
     */
    public function signIn(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id'              => 'nullable|integer',
            'employee_id'          => 'nullable|integer',
            'date'                 => 'nullable|date',
            'sign_in_time'         => 'nullable|date',
            'scheduled_start_time' => 'nullable|string',
            'scheduled_end_time'   => 'nullable|string',
            'notes'                => 'nullable|string|max:500',
        ]);

        [$employee, $user] = $this->resolveEmployeeAndUser($request);

        if (!$employee && !$user) {
            return response()->json([
                'success' => false,
                'message' => 'Employee or User identification is required for sign-in.',
            ], 422);
        }

        $date = $validated['date'] ?? Carbon::today()->toDateString();
        $now  = isset($validated['sign_in_time'])
            ? Carbon::parse($validated['sign_in_time'])
            : Carbon::now();

        // Parse scheduled timing
        if (!empty($validated['scheduled_start_time']) && !empty($validated['scheduled_end_time'])) {
            $scheduledStart = Carbon::parse($validated['scheduled_start_time'])->format('H:i:s');
            $scheduledEnd   = Carbon::parse($validated['scheduled_end_time'])->format('H:i:s');
        } else {
            [$scheduledStart, $scheduledEnd] = $this->parseShiftTimings($employee?->shift_timing);
        }

        // Evaluate Punctuality: Grace period of 15 minutes after scheduled start
        $scheduledStartObj = Carbon::parse("{$date} {$scheduledStart}");
        $graceDeadline      = $scheduledStartObj->copy()->addMinutes(15);

        $isLate = $now->greaterThan($graceDeadline);
        $status = $isLate ? 'Late' : 'Present';

        // Check for existing attendance record today
        $attendance = Attendance::where('date', $date)
            ->where(function ($q) use ($employee, $user) {
                if ($employee) {
                    $q->where('employee_id', $employee->id);
                }
                if ($user) {
                    $q->orWhere('user_id', $user->id);
                }
            })
            ->first();

        if ($attendance && $attendance->sign_in_time && !$attendance->sign_out_time) {
            return response()->json([
                'success'    => true,
                'message'    => 'Employee is already signed in for today.',
                'attendance' => $attendance,
            ]);
        }

        if (!$attendance) {
            $attendance = new Attendance();
            $attendance->date = $date;
        }

        $attendance->user_id              = $user?->id ?? $attendance->user_id;
        $attendance->employee_id          = $employee?->id ?? $attendance->employee_id;
        $attendance->scheduled_start_time = $scheduledStart;
        $attendance->scheduled_end_time   = $scheduledEnd;
        $attendance->sign_in_time         = $now;
        $attendance->sign_out_time        = null; // active
        $attendance->status               = $status;
        $attendance->leave_hours          = 0.00;
        if (!empty($validated['notes'])) {
            $attendance->notes = $validated['notes'];
        }
        $attendance->save();

        // Update employee live floor status
        if ($employee) {
            $employee->update(['status' => 'On Duty']);
        }

        return response()->json([
            'success'    => true,
            'message'    => "Sign-in recorded at {$now->format('h:i A')}. Status: {$status}",
            'attendance' => [
                'id'                   => $attendance->id,
                'employee_name'        => $employee?->name ?? $user?->name ?? 'Staff Member',
                'date'                 => $attendance->date->toDateString(),
                'sign_in_time'         => $attendance->sign_in_time->toIso8601String(),
                'scheduled_start_time' => $attendance->scheduled_start_time,
                'scheduled_end_time'   => $attendance->scheduled_end_time,
                'status'               => $attendance->status,
                'is_late'              => $isLate,
                'grace_period_minutes' => 15,
            ],
        ], 201);
    }

    /**
     * STEP 2.2: POST /api/attendance/sign-out
     * Records exact sign-out timestamp, calculates total_worked_hours and leave_hours, updates status.
     */
    public function signOut(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id'       => 'nullable|integer',
            'employee_id'   => 'nullable|integer',
            'date'          => 'nullable|date',
            'sign_out_time' => 'nullable|date',
            'notes'         => 'nullable|string|max:500',
        ]);

        [$employee, $user] = $this->resolveEmployeeAndUser($request);

        if (!$employee && !$user) {
            return response()->json([
                'success' => false,
                'message' => 'Employee or User identification is required for sign-out.',
            ], 422);
        }

        $date = $validated['date'] ?? Carbon::today()->toDateString();
        $now  = isset($validated['sign_out_time'])
            ? Carbon::parse($validated['sign_out_time'])
            : Carbon::now();

        // Find active sign-in record
        $attendance = Attendance::where('date', $date)
            ->where(function ($q) use ($employee, $user) {
                if ($employee) {
                    $q->where('employee_id', $employee->id);
                }
                if ($user) {
                    $q->orWhere('user_id', $user->id);
                }
            })
            ->whereNotNull('sign_in_time')
            ->whereNull('sign_out_time')
            ->latest('sign_in_time')
            ->first();

        // Fallback: check any record today with sign_in_time
        if (!$attendance) {
            $attendance = Attendance::where('date', $date)
                ->where(function ($q) use ($employee, $user) {
                    if ($employee) {
                        $q->where('employee_id', $employee->id);
                    }
                    if ($user) {
                        $q->orWhere('user_id', $user->id);
                    }
                })
                ->whereNotNull('sign_in_time')
                ->latest('sign_in_time')
                ->first();
        }

        if (!$attendance || !$attendance->sign_in_time) {
            return response()->json([
                'success' => false,
                'message' => 'No active sign-in record found for today.',
            ], 400);
        }

        // Calculate worked time
        $signInTime    = Carbon::parse($attendance->sign_in_time);
        $workedMinutes = max(0, $signInTime->diffInMinutes($now));
        $workedHours   = round($workedMinutes / 60, 2);

        // Calculate scheduled duration
        [, , $scheduledDuration] = $this->parseShiftTimings($employee?->shift_timing);
        if ($attendance->scheduled_start_time && $attendance->scheduled_end_time) {
            try {
                $sObj = Carbon::parse("2026-01-01 {$attendance->scheduled_start_time}");
                $eObj = Carbon::parse("2026-01-01 {$attendance->scheduled_end_time}");
                if ($eObj->lessThanOrEqualTo($sObj)) $eObj->addDay();
                $diff = round($sObj->diffInMinutes($eObj) / 60, 2);
                if ($diff > 0) $scheduledDuration = $diff;
            } catch (\Exception $e) {}
        }

        // STEP 3: Leave Management & Duration Logic
        // Half Day threshold: worked less than half of scheduled shift (e.g. < 4 hrs for an 8h shift)
        $halfDayThreshold = $scheduledDuration * 0.5;
        $leaveHours       = 0.00;
        $status           = $attendance->status; // 'Present' or 'Late' initially

        if ($workedHours < $halfDayThreshold) {
            // Worked only half or less of their scheduled hours -> Half Day Leave
            $status     = 'Half Day';
            $leaveHours = round(max(0, $scheduledDuration - $workedHours), 2);
        } elseif ($workedHours < ($scheduledDuration - 0.5)) {
            // Left early: record difference as leave/missed hours
            $leaveHours = round($scheduledDuration - $workedHours, 2);
            // Retain 'Late' if flagged, otherwise 'Present'
        } else {
            // Full shift completed
            $leaveHours = 0.00;
        }

        $attendance->sign_out_time      = $now;
        $attendance->total_worked_hours = $workedHours;
        $attendance->leave_hours        = $leaveHours;
        $attendance->status             = $status;
        if (!empty($validated['notes'])) {
            $attendance->notes = $attendance->notes
                ? $attendance->notes . ' | ' . $validated['notes']
                : $validated['notes'];
        }
        $attendance->save();

        // Update employee live status
        if ($employee) {
            $employee->update(['status' => 'Off Duty']);
        }

        return response()->json([
            'success'    => true,
            'message'    => "Sign-out recorded at {$now->format('h:i A')}. Worked {$workedHours} hrs. Status: {$status}",
            'attendance' => [
                'id'                 => $attendance->id,
                'employee_name'      => $employee?->name ?? $user?->name ?? 'Staff Member',
                'date'               => $attendance->date->toDateString(),
                'sign_in_time'       => $attendance->sign_in_time->toIso8601String(),
                'sign_out_time'      => $attendance->sign_out_time->toIso8601String(),
                'total_worked_hours' => $attendance->total_worked_hours,
                'leave_hours'        => $attendance->leave_hours,
                'status'             => $attendance->status,
            ],
        ]);
    }

    /**
     * STEP 2.3: GET /api/attendance/employee/{id}
     * Detailed monthly attendance sheet for an individual employee, listing each day's
     * sign-in, sign-out, worked hours, and any recorded leaves.
     */
    public function employeeAttendanceSheet(Request $request, $id): JsonResponse
    {
        $employee = Employee::find($id);
        $user     = User::find($id);

        if (!$employee && !$user) {
            return response()->json([
                'success' => false,
                'message' => "Employee with ID #{$id} not found.",
            ], 404);
        }

        // Determine target month and year
        $year  = (int) ($request->query('year', Carbon::now()->year));
        $month = (int) ($request->query('month', Carbon::now()->month));

        // 1. Query Attendance table records for the month
        $attendances = Attendance::whereYear('date', $year)
            ->whereMonth('date', $month)
            ->where(function ($q) use ($employee, $user) {
                if ($employee) $q->where('employee_id', $employee->id);
                if ($user) $q->orWhere('user_id', $user->id);
            })
            ->orderBy('date', 'desc')
            ->get();

        // 2. Query EmployeeShift table records for the month
        $shifts = ($employee && \Illuminate\Support\Facades\Schema::hasTable('employee_shifts'))
            ? \App\Models\EmployeeShift::where('employee_id', $employee->id)
            ->whereYear('clock_in', $year)
            ->whereMonth('clock_in', $month)
            ->orderBy('clock_in', 'desc')
            ->get()
            : collect();

        // Merge records keyed by date
        $mergedMap = [];

        foreach ($attendances as $att) {
            $dStr = $att->date->toDateString();
            $mergedMap[$dStr] = [
                'id'                   => 'att-' . $att->id,
                'date'                 => $dStr,
                'day_name'             => $att->date->format('l'),
                'scheduled_start_time' => $att->scheduled_start_time ?? '10:00:00',
                'scheduled_end_time'   => $att->scheduled_end_time ?? '18:00:00',
                'sign_in_time'         => $att->sign_in_time ? $att->sign_in_time->format('h:i A') : null,
                'sign_out_time'        => $att->sign_out_time ? $att->sign_out_time->format('h:i A') : ($att->sign_in_time ? 'Active On Floor' : null),
                'status'               => $att->status,
                'total_worked_hours'   => (float) ($att->total_worked_hours ?? 0),
                'leave_hours'          => (float) ($att->leave_hours ?? 0),
                'notes'                => $att->notes,
                'is_active_now'        => (bool) ($att->sign_in_time && !$att->sign_out_time),
                'source'               => 'attendance',
            ];
        }

        foreach ($shifts as $s) {
            $clockInObj = Carbon::parse($s->clock_in);
            $dStr = $clockInObj->toDateString();

            // If not already in mergedMap or if shift has more details
            if (!isset($mergedMap[$dStr])) {
                $clockOutObj = $s->clock_out ? Carbon::parse($s->clock_out) : null;
                $hrs = (float) ($s->total_hours ?? ($clockOutObj ? round($clockInObj->diffInMinutes($clockOutObj) / 60, 2) : 0));
                
                // map status
                $status = 'Present';
                if (!$clockOutObj) {
                    $status = 'Active';
                } elseif ($s->status === 'half_day' || ($hrs > 0 && $hrs < 4)) {
                    $status = 'Half Day';
                } elseif ($s->status === 'late') {
                    $status = 'Late';
                }

                $mergedMap[$dStr] = [
                    'id'                   => 'shift-' . $s->id,
                    'date'                 => $dStr,
                    'day_name'             => $clockInObj->format('l'),
                    'scheduled_start_time' => '10:00:00',
                    'scheduled_end_time'   => '18:00:00',
                    'sign_in_time'         => $clockInObj->format('h:i A'),
                    'sign_out_time'        => $clockOutObj ? $clockOutObj->format('h:i A') : 'Active On Floor',
                    'status'               => $status,
                    'total_worked_hours'   => $hrs,
                    'leave_hours'          => $status === 'Half Day' ? max(0, 8.0 - $hrs) : 0.0,
                    'notes'                => 'Operational POS / Floor Shift',
                    'is_active_now'        => !$clockOutObj,
                    'source'               => 'employee_shift',
                ];
            }
        }

        // Sort records chronologically descending
        $records = array_values($mergedMap);
        usort($records, fn($a, $b) => strcmp($b['date'], $a['date']));

        // Aggregation Metrics
        $totalRecords    = count($records);
        $presentCount    = 0;
        $lateCount       = 0;
        $halfDayCount    = 0;
        $fullDayLeaves   = 0;
        $absentCount     = 0;
        $totalWorkedHrs  = 0.0;
        $totalLeaveHrs   = 0.0;

        foreach ($records as $r) {
            $totalWorkedHrs += $r['total_worked_hours'];
            $totalLeaveHrs  += $r['leave_hours'];
            match ($r['status']) {
                'Present', 'Active' => $presentCount++,
                'Late'              => $lateCount++,
                'Half Day'          => $halfDayCount++,
                'Full Day Leave'    => $fullDayLeaves++,
                'Absent'            => $absentCount++,
                default             => $presentCount++,
            };
        }

        $evaluatedTotal  = $presentCount + $lateCount;
        $punctualityRate = $evaluatedTotal > 0
            ? round(($presentCount / $evaluatedTotal) * 100, 1)
            : 100.0;

        $attendanceRate = $totalRecords > 0
            ? round((($presentCount + $lateCount + ($halfDayCount * 0.5)) / $totalRecords) * 100, 1)
            : 96.8;

        return response()->json([
            'success'  => true,
            'employee' => [
                'id'            => $employee?->id ?? $user?->id,
                'employee_code' => $employee?->employee_code ?? 'EMP-' . $id,
                'name'          => $employee?->name ?? $user?->name,
                'email'         => $employee?->email ?? $user?->email,
                'phone'         => $employee?->phone ?? 'N/A',
                'role'          => $employee?->role ?? 'Staff Member',
                'department'    => $employee?->department ?? 'Operations',
                'shift_timing'  => $employee?->shift_timing ?? '10:00 AM - 06:00 PM',
                'status'        => $employee?->status ?? 'Off Duty',
            ],
            'period'   => [
                'month'      => $month,
                'month_name' => Carbon::createFromDate($year, $month, 1)->format('F'),
                'year'       => $year,
            ],
            'summary'  => [
                'total_recorded_days' => $totalRecords,
                'present_days'        => $presentCount,
                'late_days'           => $lateCount,
                'half_day_leaves'     => $halfDayCount,
                'full_day_leaves'     => $fullDayLeaves,
                'absent_days'         => $absentCount,
                'total_worked_hours'  => round($totalWorkedHrs, 2),
                'total_leave_hours'   => round($totalLeaveHrs, 2),
                'punctuality_rate'    => $punctualityRate,
                'attendance_rate'     => $attendanceRate,
            ],
            'records'  => $records,
        ]);
    }

    public function recordLeave(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id'     => 'nullable|integer',
            'employee_id' => 'nullable|integer',
            'date'        => 'required|date',
            'status'      => 'required|in:Full Day Leave,Half Day,Absent,Present',
            'leave_hours' => 'nullable|numeric|min:0',
            'notes'       => 'nullable|string|max:500',
        ]);

        [$employee, $user] = $this->resolveEmployeeAndUser($request);

        if (!$employee && !$user) {
            return response()->json([
                'success' => false,
                'message' => 'Employee or User identification is required.',
            ], 422);
        }

        [, , $scheduledDuration] = $this->parseShiftTimings($employee?->shift_timing);

        $leaveHours = isset($validated['leave_hours'])
            ? (float) $validated['leave_hours']
            : ($validated['status'] === 'Full Day Leave' ? $scheduledDuration : ($scheduledDuration * 0.5));

        $attendance = Attendance::firstOrNew([
            'date' => $validated['date'],
            'employee_id' => $employee?->id,
        ]);

        $attendance->user_id            = $user?->id ?? $attendance->user_id;
        $attendance->status             = $validated['status'];
        $attendance->leave_hours        = $leaveHours;
        $attendance->total_worked_hours = $validated['status'] === 'Full Day Leave' || $validated['status'] === 'Absent'
            ? 0.00
            : $attendance->total_worked_hours;
        $attendance->notes              = $validated['notes'] ?? $attendance->notes;
        $attendance->save();

        return response()->json([
            'success'    => true,
            'message'    => "Leave recorded for {$attendance->date->toDateString()} as '{$attendance->status}' ({$attendance->leave_hours} hrs).",
            'attendance' => $attendance,
        ]);
    }

    /**
     * STEP 3: POST /api/attendance/evaluate-missed-shifts
     * Auto-evaluates scheduled staff who did not sign in: marks them as 'Full Day Leave' or 'Absent'.
     */
    public function evaluateMissedShifts(Request $request): JsonResponse
    {
        $date = $request->input('date', Carbon::today()->toDateString());
        
        // Find all active operational employees
        $employees = Employee::whereNotIn('role', ['Admin', 'Manager', 'Store Manager'])
            ->get();

        $updatedCount = 0;
        foreach ($employees as $emp) {
            $record = Attendance::where('date', $date)
                ->where('employee_id', $emp->id)
                ->first();

            // If no record exists at all for the day
            if (!$record) {
                [, , $duration] = $this->parseShiftTimings($emp->shift_timing);
                Attendance::create([
                    'employee_id'        => $emp->id,
                    'date'               => $date,
                    'status'             => 'Full Day Leave',
                    'leave_hours'        => $duration,
                    'total_worked_hours' => 0.00,
                    'notes'              => 'Auto-evaluated: No sign-in recorded for shift schedule.',
                ]);
                $updatedCount++;
            }
        }

        return response()->json([
            'success'       => true,
            'message'       => "Evaluated missed shifts for {$date}. Generated {$updatedCount} leave records.",
            'updated_count' => $updatedCount,
        ]);
    }

    /**
     * STEP 4: GET /api/manager/attendance-summary
     * Aggregates overall attendance rates, punctuality metrics, daily staff punch statuses,
     * and active leave hours for the manager's oversight panel (read-only).
     */
    public function managerAttendanceSummary(Request $request): JsonResponse
    {
        $date = $request->query('date', Carbon::today()->toDateString());

        // Operational staff (excluding admin/manager roles)
        $staffMembers = Employee::whereNotIn('role', ['Admin', 'Manager', 'Store Manager'])
            ->orderBy('name')
            ->get();

        $attendanceRecords = Attendance::where('date', $date)->get()->keyBy('employee_id');

        $totalStaff    = $staffMembers->count();
        $presentCount  = 0;
        $lateCount     = 0;
        $halfDayCount  = 0;
        $leaveCount    = 0;
        $absentCount   = 0;
        $activeNow     = 0;
        $totalWorked   = 0.0;
        $totalLeaves   = 0.0;

        $staffRoster = $staffMembers->map(function ($emp) use (
            $attendanceRecords,
            &$presentCount,
            &$lateCount,
            &$halfDayCount,
            &$leaveCount,
            &$absentCount,
            &$activeNow,
            &$totalWorked,
            &$totalLeaves
        ) {
            $record = $attendanceRecords->get($emp->id);

            $signInStr  = $record?->sign_in_time ? $record->sign_in_time->format('h:i A') : 'Not signed in';
            $signOutStr = $record?->sign_out_time ? $record->sign_out_time->format('h:i A') : ($record?->sign_in_time ? 'Active' : '-');
            $isActive   = $record?->sign_in_time && !$record?->sign_out_time;
            $status     = $record?->status ?? ($emp->status === 'On Duty' ? 'Present' : 'Scheduled');

            if ($isActive) {
                $activeNow++;
            }

            if ($record) {
                $totalWorked += (float) ($record->total_worked_hours ?? 0);
                $totalLeaves += (float) ($record->leave_hours ?? 0);

                match ($record->status) {
                    'Present'        => $presentCount++,
                    'Late'           => $lateCount++,
                    'Half Day'       => $halfDayCount++,
                    'Full Day Leave' => $leaveCount++,
                    'Absent'         => $absentCount++,
                    default          => null,
                };
            }

            return [
                'employee_id'        => $emp->id,
                'employee_code'      => $emp->employee_code,
                'name'               => $emp->name,
                'role'               => $emp->role,
                'department'         => $emp->department,
                'shift_timing'       => $emp->shift_timing,
                'current_duty'       => $emp->status,
                'attendance_status'  => $status,
                'sign_in_time'       => $signInStr,
                'sign_out_time'      => $signOutStr,
                'total_worked_hours' => (float) ($record?->total_worked_hours ?? 0),
                'leave_hours'        => (float) ($record?->leave_hours ?? 0),
                'is_active_now'      => $isActive,
                'notes'              => $record?->notes,
            ];
        });

        $evaluatedTotal  = $presentCount + $lateCount;
        $punctualityRate = $evaluatedTotal > 0
            ? round(($presentCount / $evaluatedTotal) * 100, 1)
            : 100.0;

        $attendanceRate  = $totalStaff > 0
            ? round((($presentCount + $lateCount + ($halfDayCount * 0.5)) / $totalStaff) * 100, 1)
            : 100.0;

        return response()->json([
            'success'   => true,
            'date'      => $date,
            'overview'  => [
                'total_operational_staff' => $totalStaff,
                'present_on_time'         => $presentCount,
                'late_arrivals'           => $lateCount,
                'half_day_leaves'         => $halfDayCount,
                'full_day_leaves'         => $leaveCount,
                'absent'                  => $absentCount,
                'active_on_floor_now'     => $activeNow,
                'total_worked_hours_today'=> round($totalWorked, 2),
                'total_leave_hours_today' => round($totalLeaves, 2),
                'punctuality_rate'        => $punctualityRate,
                'attendance_rate'         => $attendanceRate,
            ],
            'staff_roster' => $staffRoster,
        ]);
    }
}
