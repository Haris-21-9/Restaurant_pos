<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\Employee;
use App\Models\ShiftLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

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

        if ($employee && !$user && $employee->email) {
            $user = User::where('email', $employee->email)->first();
        }
        if (!$employee && $user && $user->email) {
            $employee = Employee::where('email', $user->email)->first();
        }

        if (!$employee && !$user) {
            return response()->json([
                'success' => false,
                'message' => "Employee with ID #{$id} not found.",
            ], 404);
        }

        // Determine target month and year
        $year  = (int) ($request->query('year', Carbon::now()->year));
        $month = (int) ($request->query('month', Carbon::now()->month));

        [$schedStart, $schedEnd, $schedDuration] = $this->parseShiftTimings($employee?->shift_timing);

        // 1. Query Attendance table records for the month
        $attendances = Schema::hasTable('attendances') && Schema::hasColumn('attendances', 'date')
            ? Attendance::whereYear('date', $year)
                ->whereMonth('date', $month)
                ->where(function ($q) use ($employee, $user) {
                    if ($employee) $q->where('employee_id', $employee->id);
                    if ($user) $q->orWhere('user_id', $user->id);
                })
                ->orderBy('date', 'desc')
                ->get()
            : collect();

        // 2. Query EmployeeShift table records for the month
        $shifts = ($employee && Schema::hasTable('employee_shifts'))
            ? \App\Models\EmployeeShift::where('employee_id', $employee->id)
                ->whereYear('clock_in', $year)
                ->whereMonth('clock_in', $month)
                ->orderBy('clock_in', 'desc')
                ->get()
            : collect();

        // 3. Query ShiftLog table records for the month (fallback/sync for POS/Login punches)
        $shiftLogs = ($user && Schema::hasTable('shift_logs'))
            ? ShiftLog::where('user_id', $user->id)
                ->whereYear('clock_in', $year)
                ->whereMonth('clock_in', $month)
                ->orderBy('clock_in', 'desc')
                ->get()
            : collect();

        $now = Carbon::now();

        // Merge records keyed by date (Attendance > EmployeeShift > ShiftLog)
        $mergedMap = [];

        foreach ($attendances as $att) {
            $dStr = $att->date->toDateString();
            $isActiveNow = (bool) ($att->sign_in_time && !$att->sign_out_time);
            $workedHrs = (float) ($att->total_worked_hours ?? 0);
            if ($isActiveNow && $att->sign_in_time) {
                $workedHrs = round(max(0, Carbon::parse($att->sign_in_time)->diffInMinutes($now)) / 60, 2);
            }

            $lateMins = 0;
            if ($att->sign_in_time) {
                $schedStartDt = Carbon::parse($dStr . ' ' . ($att->scheduled_start_time ?? $schedStart));
                $diffMins = $schedStartDt->diffInMinutes(Carbon::parse($att->sign_in_time), false);
                if ($diffMins > 15) {
                    $lateMins = (int) $diffMins;
                }
            }

            $overtimeHrs = $workedHrs > $schedDuration ? round($workedHrs - $schedDuration, 2) : 0.0;
            $undertimeHrs = (!$isActiveNow && $workedHrs > 0 && $workedHrs < $schedDuration)
                ? round($schedDuration - $workedHrs, 2)
                : 0.0;

            $mergedMap[$dStr] = [
                'id'                   => 'att-' . $att->id,
                'date'                 => $dStr,
                'day_name'             => $att->date->format('l'),
                'scheduled_start_time' => $att->scheduled_start_time ?? $schedStart,
                'scheduled_end_time'   => $att->scheduled_end_time ?? $schedEnd,
                'sign_in_time'         => $att->sign_in_time ? $att->sign_in_time->format('h:i A') : null,
                'sign_out_time'        => $att->sign_out_time ? $att->sign_out_time->format('h:i A') : ($att->sign_in_time ? 'Active On Floor' : null),
                'sign_in_iso'          => $att->sign_in_time ? $att->sign_in_time->toIso8601String() : null,
                'sign_out_iso'         => $att->sign_out_time ? $att->sign_out_time->toIso8601String() : null,
                'status'               => $att->status,
                'total_worked_hours'   => $workedHrs,
                'leave_hours'          => (float) ($att->leave_hours ?? 0),
                'late_minutes'         => $lateMins,
                'overtime_hours'       => $overtimeHrs,
                'undertime_hours'      => $undertimeHrs,
                'notes'                => $att->notes,
                'is_active_now'        => $isActiveNow,
                'source'               => 'attendance',
            ];
        }

        foreach ($shifts as $s) {
            $clockInObj = Carbon::parse($s->clock_in);
            $dStr = $clockInObj->toDateString();

            if (!isset($mergedMap[$dStr])) {
                $clockOutObj = $s->clock_out ? Carbon::parse($s->clock_out) : null;
                $isActiveNow = !$clockOutObj;
                $hrs = (float) ($s->total_hours ?: ($clockOutObj
                    ? round($clockInObj->diffInMinutes($clockOutObj) / 60, 2)
                    : ($clockInObj->isToday() ? round($clockInObj->diffInMinutes($now) / 60, 2) : 8.0)));

                $status = 'Present';
                if ($isActiveNow) {
                    $status = ($employee && strtolower((string) $employee->status) === 'on break') ? 'On Break' : 'Active';
                } elseif ($s->status === 'few_hours' || ($hrs > 0 && $hrs < 2)) {
                    $status = 'Half Day';
                } elseif ($s->status === 'half_day' || ($hrs > 0 && $hrs < ($schedDuration * 0.5))) {
                    $status = 'Half Day';
                } elseif ($s->status === 'late') {
                    $status = 'Late';
                }

                $schedStartDt = Carbon::parse($dStr . ' ' . $schedStart);
                $diffMins = $schedStartDt->diffInMinutes($clockInObj, false);
                $lateMins = $diffMins > 15 ? (int) $diffMins : 0;

                $overtimeHrs = $hrs > $schedDuration ? round($hrs - $schedDuration, 2) : 0.0;
                $undertimeHrs = (!$isActiveNow && $hrs > 0 && $hrs < $schedDuration)
                    ? round($schedDuration - $hrs, 2)
                    : 0.0;

                $mergedMap[$dStr] = [
                    'id'                   => 'shift-' . $s->id,
                    'date'                 => $dStr,
                    'day_name'             => $clockInObj->format('l'),
                    'scheduled_start_time' => $schedStart,
                    'scheduled_end_time'   => $schedEnd,
                    'sign_in_time'         => $clockInObj->format('h:i A'),
                    'sign_out_time'        => $clockOutObj ? $clockOutObj->format('h:i A') : 'Active On Floor',
                    'sign_in_iso'          => $clockInObj->toIso8601String(),
                    'sign_out_iso'         => $clockOutObj ? $clockOutObj->toIso8601String() : null,
                    'status'               => $status,
                    'total_worked_hours'   => $hrs,
                    'leave_hours'          => $status === 'Half Day' ? round(max(0, $schedDuration - $hrs), 2) : 0.0,
                    'late_minutes'         => $lateMins,
                    'overtime_hours'       => $overtimeHrs,
                    'undertime_hours'      => $undertimeHrs,
                    'notes'                => 'Operational POS / Floor Shift',
                    'is_active_now'        => $isActiveNow,
                    'source'               => 'employee_shift',
                ];
            }
        }

        foreach ($shiftLogs as $sl) {
            $clockInObj = Carbon::parse($sl->clock_in);
            $dStr = $clockInObj->toDateString();

            if (!isset($mergedMap[$dStr])) {
                $clockOutObj = $sl->clock_out ? Carbon::parse($sl->clock_out) : null;
                $isActiveNow = !$clockOutObj;
                $hrs = $sl->duration_minutes
                    ? round(((int) $sl->duration_minutes) / 60, 2)
                    : ($clockOutObj
                        ? round($clockInObj->diffInMinutes($clockOutObj) / 60, 2)
                        : ($clockInObj->isToday() ? round($clockInObj->diffInMinutes($now) / 60, 2) : 8.0));

                $schedStartDt = Carbon::parse($dStr . ' ' . $schedStart);
                $diffMins = $schedStartDt->diffInMinutes($clockInObj, false);
                $lateMins = $diffMins > 15 ? (int) $diffMins : 0;

                $status = 'Present';
                if ($isActiveNow) {
                    $status = ($employee && strtolower((string) $employee->status) === 'on break') ? 'On Break' : 'Active';
                } elseif ($hrs > 0 && $hrs < ($schedDuration * 0.5)) {
                    $status = 'Half Day';
                } elseif ($lateMins > 0) {
                    $status = 'Late';
                }

                $mergedMap[$dStr] = [
                    'id'                   => 'log-' . $sl->id,
                    'date'                 => $dStr,
                    'day_name'             => $clockInObj->format('l'),
                    'scheduled_start_time' => $schedStart,
                    'scheduled_end_time'   => $schedEnd,
                    'sign_in_time'         => $clockInObj->format('h:i A'),
                    'sign_out_time'        => $clockOutObj ? $clockOutObj->format('h:i A') : 'Active On Floor',
                    'sign_in_iso'          => $clockInObj->toIso8601String(),
                    'sign_out_iso'         => $clockOutObj ? $clockOutObj->toIso8601String() : null,
                    'status'               => $status,
                    'total_worked_hours'   => $hrs,
                    'leave_hours'          => $status === 'Half Day' ? round(max(0, $schedDuration - $hrs), 2) : 0.0,
                    'late_minutes'         => $lateMins,
                    'overtime_hours'       => $hrs > $schedDuration ? round($hrs - $schedDuration, 2) : 0.0,
                    'undertime_hours'      => (!$isActiveNow && $hrs > 0 && $hrs < $schedDuration) ? round($schedDuration - $hrs, 2) : 0.0,
                    'notes'                => 'Terminal Shift Log',
                    'is_active_now'        => $isActiveNow,
                    'source'               => 'shift_log',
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
            $totalWorkedHrs += (float) $r['total_worked_hours'];
            $totalLeaveHrs  += (float) $r['leave_hours'];
            match ($r['status']) {
                'Present', 'Active', 'On Break' => $presentCount++,
                'Late'                          => $lateCount++,
                'Half Day'                      => $halfDayCount++,
                'Full Day Leave', 'Absent'      => $absentCount++,
                default                         => $presentCount++,
            };
        }

        $evaluatedTotal  = $presentCount + $lateCount;
        $punctualityRate = $evaluatedTotal > 0
            ? round(($presentCount / $evaluatedTotal) * 100, 1)
            : 100.0;

        $attendanceRate = $totalRecords > 0
            ? round((($presentCount + $lateCount + ($halfDayCount * 0.5)) / $totalRecords) * 100, 1)
            : 0.0;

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
                'shift_timing'  => $employee?->shift_timing ?? 'Morning (09:00 AM - 05:00 PM)',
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

    /**
     * Toggle meal break status for an employee and persist in employees table.
     */
    public function toggleBreak(Request $request): JsonResponse
    {
        [$employee] = $this->resolveEmployeeAndUser($request);
        if (!$employee) {
            return response()->json([
                'success' => false,
                'message' => 'Employee not found.',
            ], 404);
        }

        $requestedStatus = $request->input('status');
        $currentlyBreak = strtolower((string) $employee->status) === 'on break' || strtolower((string) $employee->status) === 'break';
        $nextStatus = $requestedStatus ?: ($currentlyBreak ? 'On Duty' : 'On Break');

        $employee->update(['status' => $nextStatus]);
        Cache::forget('api_employees_list');

        return response()->json([
            'success'  => true,
            'is_break' => strtolower($nextStatus) === 'on break',
            'status'   => $nextStatus,
            'message'  => strtolower($nextStatus) === 'on break'
                ? "Break logged: {$employee->name} is now On Break."
                : "Break ended: {$employee->name} returned to On Duty.",
        ]);
    }

    public function recordLeave(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id'       => 'nullable|integer',
            'employee_id'   => 'nullable|integer',
            'date'          => 'required|date',
            'status'        => 'required|in:Full Day Leave,Half Day,Absent,Present,Late',
            'leave_hours'   => 'nullable|numeric|min:0',
            'sign_in_time'  => 'nullable|string|max:40',
            'sign_out_time' => 'nullable|string|max:40',
            'notes'         => 'nullable|string|max:500',
        ]);

        [$employee, $user] = $this->resolveEmployeeAndUser($request);

        if (!$employee && !$user) {
            return response()->json([
                'success' => false,
                'message' => 'Employee or User identification is required.',
            ], 422);
        }

        [$schedStart, $schedEnd, $scheduledDuration] = $this->parseShiftTimings($employee?->shift_timing);

        $dateStr = Carbon::parse($validated['date'])->toDateString();
        $attendance = Attendance::firstOrNew([
            'date'        => $dateStr,
            'employee_id' => $employee?->id,
        ]);

        $signInObj = null;
        $signOutObj = null;
        if (!empty($validated['sign_in_time'])) {
            try {
                $signInObj = Carbon::parse($dateStr . ' ' . $validated['sign_in_time']);
            } catch (\Throwable $e) {}
        }
        if (!empty($validated['sign_out_time'])) {
            try {
                $signOutObj = Carbon::parse($dateStr . ' ' . $validated['sign_out_time']);
                if ($signInObj && $signOutObj->lessThanOrEqualTo($signInObj)) {
                    $signOutObj->addDay();
                }
            } catch (\Throwable $e) {}
        }

        $workedHours = $attendance->total_worked_hours ?? 0.00;
        if ($signInObj && $signOutObj) {
            $workedHours = round(max(0, $signInObj->diffInMinutes($signOutObj)) / 60, 2);
        } elseif ($validated['status'] === 'Full Day Leave' || $validated['status'] === 'Absent') {
            $workedHours = 0.00;
        } elseif ($validated['status'] === 'Present' && (float) $workedHours === 0.0) {
            $workedHours = $scheduledDuration;
        } elseif ($validated['status'] === 'Half Day' && (float) $workedHours === 0.0) {
            $workedHours = round($scheduledDuration * 0.5, 2);
        }

        $leaveHours = isset($validated['leave_hours'])
            ? (float) $validated['leave_hours']
            : match ($validated['status']) {
                'Full Day Leave', 'Absent' => $scheduledDuration,
                'Half Day' => round(max(0, $scheduledDuration - (float) $workedHours), 2),
                default => 0.00,
            };

        $attendance->user_id              = $user?->id ?? $attendance->user_id;
        $attendance->scheduled_start_time = $attendance->scheduled_start_time ?: $schedStart;
        $attendance->scheduled_end_time   = $attendance->scheduled_end_time ?: $schedEnd;
        if ($validated['status'] === 'Full Day Leave' || $validated['status'] === 'Absent') {
            $attendance->sign_in_time = null;
            $attendance->sign_out_time = null;
        } else {
            if ($signInObj) {
                $attendance->sign_in_time = $signInObj;
            }
            if ($signOutObj) {
                $attendance->sign_out_time = $signOutObj;
            }
        }
        $normalizedStatus = $validated['status'] === 'Full Day Leave' ? 'Absent' : $validated['status'];
        $attendance->status               = $normalizedStatus;
        $attendance->leave_hours          = $leaveHours;
        $attendance->total_worked_hours   = $workedHours;
        $attendance->notes                = $validated['notes'] ?? ($attendance->notes ?: "Recorded {$normalizedStatus} by supervisor");
        $attendance->save();

        return response()->json([
            'success'    => true,
            'message'    => "Attendance updated for {$dateStr} as '{$attendance->status}'.",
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
     * active leave hours, and current week coverage for the manager's oversight panel.
     */
    public function managerAttendanceSummary(Request $request): JsonResponse
    {
        $date = $request->query('date', Carbon::today()->toDateString());
        $now = Carbon::now();

        // Operational staff (excluding admin/manager roles)
        $staffMembers = Employee::all()
            ->filter(function ($e) {
                $r = strtolower(trim($e->role ?? ''));
                return !str_contains($r, 'admin') && !str_contains($r, 'manager') && !str_contains($r, 'owner');
            })
            ->sortBy('name')
            ->values();

        $attendanceRecords = (Schema::hasTable('attendances') && Schema::hasColumn('attendances', 'date'))
            ? Attendance::where('date', $date)->get()->keyBy('employee_id')
            : collect();

        $employeeShiftsToday = Schema::hasTable('employee_shifts')
            ? \App\Models\EmployeeShift::whereDate('clock_in', $date)->orderBy('clock_in', 'desc')->get()->groupBy('employee_id')
            : collect();

        $usersByEmail = User::whereIn('email', $staffMembers->pluck('email')->filter()->toArray())
            ->get()
            ->keyBy(fn($u) => strtolower(trim($u->email)));

        $shiftLogsToday = Schema::hasTable('shift_logs')
            ? ShiftLog::whereDate('clock_in', $date)->orderBy('clock_in', 'desc')->get()->groupBy('user_id')
            : collect();

        $totalStaff    = $staffMembers->count();
        $presentCount  = 0;
        $lateCount     = 0;
        $halfDayCount  = 0;
        $leaveCount    = 0;
        $absentCount   = 0;
        $activeNow     = 0;
        $onBreakCount  = 0;
        $totalWorked   = 0.0;
        $totalLeaves   = 0.0;

        $staffRoster = $staffMembers->map(function ($emp) use (
            $attendanceRecords,
            $employeeShiftsToday,
            $usersByEmail,
            $shiftLogsToday,
            $now,
            &$presentCount,
            &$lateCount,
            &$halfDayCount,
            &$leaveCount,
            &$absentCount,
            &$activeNow,
            &$onBreakCount,
            &$totalWorked,
            &$totalLeaves
        ) {
            $record = $attendanceRecords->get($emp->id);
            $empShift = $employeeShiftsToday->get($emp->id)?->first();
            $linkedUser = $emp->email ? $usersByEmail->get(strtolower(trim($emp->email))) : null;
            $shiftLog = $linkedUser ? $shiftLogsToday->get($linkedUser->id)?->first() : null;

            $empStatusLower = strtolower(trim((string) $emp->status));
            $isBreak = $empStatusLower === 'on break' || $empStatusLower === 'break';
            $isOnDuty = $empStatusLower === 'on duty' || $empStatusLower === 'active';

            $signInStr  = 'Not signed in';
            $signOutStr = '-';
            $signInIso  = null;
            $signOutIso = null;
            $isActive   = false;
            $workedHrs  = 0.0;
            $leaveHrs   = 0.0;
            $status     = $isBreak ? 'On Break' : ($isOnDuty ? 'Active' : 'Scheduled');
            $notes      = null;

            if ($record) {
                $signInStr  = $record->sign_in_time ? $record->sign_in_time->format('h:i A') : 'Not signed in';
                $signOutStr = $record->sign_out_time ? $record->sign_out_time->format('h:i A') : ($record->sign_in_time ? 'Active' : '-');
                $signInIso  = $record->sign_in_time ? $record->sign_in_time->toIso8601String() : null;
                $signOutIso = $record->sign_out_time ? $record->sign_out_time->toIso8601String() : null;
                $isActive   = (bool) ($record->sign_in_time && !$record->sign_out_time);
                $workedHrs  = $isActive && $record->sign_in_time
                    ? round(max(0, Carbon::parse($record->sign_in_time)->diffInMinutes($now)) / 60, 2)
                    : (float) ($record->total_worked_hours ?? 0);
                $leaveHrs   = (float) ($record->leave_hours ?? 0);
                $status     = $isBreak ? 'On Break' : ($record->status ?? 'Present');
                $notes      = $record->notes;
            } elseif ($empShift || $shiftLog) {
                $src = $empShift ?? $shiftLog;
                $clockInObj = Carbon::parse($src->clock_in);
                $clockOutObj = $src->clock_out ? Carbon::parse($src->clock_out) : null;
                $isActive = !$clockOutObj || $isOnDuty;
                $signInStr = $clockInObj->format('h:i A');
                $signOutStr = $clockOutObj ? $clockOutObj->format('h:i A') : 'Active';
                $signInIso = $clockInObj->toIso8601String();
                $signOutIso = $clockOutObj ? $clockOutObj->toIso8601String() : null;
                $workedHrs = $clockOutObj
                    ? (float) ($src->total_hours ?? round($clockInObj->diffInMinutes($clockOutObj) / 60, 2))
                    : round(max(0, $clockInObj->diffInMinutes($now)) / 60, 2);

                if ($isBreak) {
                    $status = 'On Break';
                } elseif (!$clockOutObj) {
                    $status = ($empShift && $empShift->status === 'late') ? 'Late' : 'Present';
                } else {
                    $status = match ($empShift->status ?? 'present') {
                        'half_day', 'few_hours' => 'Half Day',
                        'late' => 'Late',
                        default => 'Present',
                    };
                }
            } elseif ($isOnDuty) {
                $isActive = true;
                $status = 'Present';
            }

            if ($isBreak) {
                $onBreakCount++;
            } elseif ($isActive || $isOnDuty) {
                $activeNow++;
            }

            $totalWorked += $workedHrs;
            $totalLeaves += $leaveHrs;

            match ($status) {
                'Present', 'Active', 'On Break' => $presentCount++,
                'Late'                          => $lateCount++,
                'Half Day'                      => $halfDayCount++,
                'Full Day Leave'                => $leaveCount++,
                'Absent'                        => $absentCount++,
                default                         => null,
            };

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
                'sign_in_iso'        => $signInIso,
                'sign_out_iso'       => $signOutIso,
                'total_worked_hours' => round($workedHrs, 2),
                'leave_hours'        => round($leaveHrs, 2),
                'is_active_now'      => $isActive,
                'notes'              => $notes,
            ];
        });

        $evaluatedTotal  = $presentCount + $lateCount;
        $punctualityRate = $evaluatedTotal > 0
            ? round(($presentCount / $evaluatedTotal) * 100, 1)
            : 100.0;

        $attendanceRate  = $totalStaff > 0
            ? round((($presentCount + $lateCount + ($halfDayCount * 0.5)) / $totalStaff) * 100, 1)
            : 0.0;

        // Compute current week (Mon - Sun) real coverage
        $weekStart = Carbon::parse($date)->startOfWeek(Carbon::MONDAY);
        $weeklyCoverage = [];
        for ($d = 0; $d < 7; $d++) {
            $dayDt = $weekStart->copy()->addDays($d);
            $dayIso = $dayDt->toDateString();
            $isToday = $dayIso === $now->toDateString();
            $isFuture = $dayDt->isAfter($now->copy()->endOfDay());

            $dayEmpIds = collect();
            if (Schema::hasTable('attendances') && Schema::hasColumn('attendances', 'date')) {
                $dayEmpIds = $dayEmpIds->merge(
                    Attendance::where('date', $dayIso)
                        ->whereNotIn('status', ['Absent', 'Full Day Leave'])
                        ->pluck('employee_id')
                );
            }
            if (Schema::hasTable('employee_shifts')) {
                $dayEmpIds = $dayEmpIds->merge(
                    \App\Models\EmployeeShift::whereDate('clock_in', $dayIso)->pluck('employee_id')
                );
            }

            $coveredCount = $dayEmpIds->filter()->unique()->count();
            if ($isToday && $activeNow > $coveredCount) {
                $coveredCount = $activeNow;
            }
            $presentPct = $totalStaff > 0 ? min(100, (int) round(($coveredCount / $totalStaff) * 100)) : 0;
            $breakPct = ($isToday && $totalStaff > 0 && $onBreakCount > 0)
                ? min(100 - $presentPct, (int) round(($onBreakCount / $totalStaff) * 100))
                : 0;

            $weeklyCoverage[] = [
                'day'        => $dayDt->format('D'),
                'date'       => $isToday ? 'Today' : $dayDt->format('M d'),
                'iso'        => $dayIso,
                'presentPct' => $isFuture ? 0 : $presentPct,
                'breakPct'   => $breakPct,
                'covered'    => $coveredCount,
                'total'      => $totalStaff,
                'statusText' => $isFuture
                    ? ($dayDt->isWeekend() ? 'Weekend (Upcoming)' : 'Scheduled (Upcoming)')
                    : "{$presentPct}% Coverage ({$coveredCount}/{$totalStaff} staff)",
            ];
        }

        $avgShiftHours = ($presentCount + $lateCount + $halfDayCount) > 0
            ? round($totalWorked / max(1, $presentCount + $lateCount + $halfDayCount), 1)
            : 0.0;

        return response()->json([
            'success'   => true,
            'date'      => $date,
            'overview'  => [
                'total_operational_staff'  => $totalStaff,
                'present_on_time'          => $presentCount,
                'late_arrivals'            => $lateCount,
                'half_day_leaves'          => $halfDayCount,
                'full_day_leaves'          => $leaveCount,
                'absent'                   => $absentCount,
                'active_on_floor_now'      => $activeNow,
                'on_break_now'             => $onBreakCount,
                'total_worked_hours_today' => round($totalWorked, 2),
                'average_daily_shift_hrs'  => $avgShiftHours,
                'total_leave_hours_today'  => round($totalLeaves, 2),
                'punctuality_rate'         => $punctualityRate,
                'attendance_rate'          => $attendanceRate,
            ],
            'weekly_coverage' => $weeklyCoverage,
            'staff_roster'    => $staffRoster,
        ]);
    }
}
