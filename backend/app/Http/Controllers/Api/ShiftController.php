<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller as BaseController;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\EmployeeShift;
use App\Models\ShiftLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

class ShiftController extends \App\Http\Controllers\Controller
{
    /**
     * Resolve the authenticated user from request payload, Sanctum, or JWT Bearer.
     */
    protected function resolveUser(Request $request): ?User
    {
        // 1. Direct explicit cashier/employee attributes from request payload
        $inputEmail = $request->input('cashier_email') ?? $request->input('email');
        $inputEmpId = $request->input('employee_id') ?? $request->input('user_id');
        $inputName = $request->input('cashier_name') ?? $request->input('name');

        if ($inputEmail && str_contains($inputEmail, '@')) {
            $emp = Employee::where('email', $inputEmail)->first();
            if ($emp) {
                return User::firstOrCreate(
                    ['email' => $emp->email],
                    [
                        'name'     => $emp->name,
                        'password' => $emp->password ?: Hash::make('password123'),
                    ]
                );
            }
            $user = User::where('email', $inputEmail)->first();
            if ($user) return $user;
        }

        if ($inputEmpId) {
            $emp = null;
            if (is_numeric($inputEmpId)) {
                $emp = Employee::find($inputEmpId);
            }
            if (!$emp && is_string($inputEmpId)) {
                $emp = Employee::where('employee_code', $inputEmpId)
                    ->orWhere('email', $inputEmpId)
                    ->orWhere('name', $inputEmpId)
                    ->first();
            }
            if ($emp) {
                return User::firstOrCreate(
                    ['email' => $emp->email ?: "employee_{$emp->id}@restaurant.pos"],
                    [
                        'name'     => $emp->name,
                        'password' => $emp->password ?: Hash::make('password123'),
                    ]
                );
            }
            if (is_numeric($inputEmpId)) {
                if ($user = User::find($inputEmpId)) {
                    return $user;
                }
            }
        }

        if ($inputName && strtolower($inputName) !== 'cashier') {
            $emp = Employee::where('name', $inputName)->first();
            if ($emp) {
                return User::firstOrCreate(
                    ['email' => $emp->email ?: "employee_{$emp->id}@restaurant.pos"],
                    [
                        'name'     => $emp->name,
                        'password' => $emp->password ?: Hash::make('password123'),
                    ]
                );
            }
            $user = User::where('name', $inputName)->first();
            if ($user) return $user;
        }

        // 2. Check Laravel built-in auth (Sanctum)
        if ($user = $request->user()) {
            return $user;
        }

        // 3. Check Authorization: Bearer <jwt>
        $authHeader = $request->header('Authorization');
        if ($authHeader && preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
            $jwt = $matches[1];
            $parts = explode('.', $jwt);
            if (count($parts) === 3) {
                $payloadJson = base64_decode(strtr($parts[1], '-_', '+/'));
                $payload = json_decode($payloadJson, true);
                if (is_array($payload)) {
                    $userId = $payload['sub'] ?? $payload['id'] ?? null;
                    $email = $payload['email'] ?? null;

                    if ($email && ($emp = Employee::where('email', $email)->first())) {
                        return User::firstOrCreate(
                            ['email' => $emp->email],
                            [
                                'name'     => $emp->name,
                                'password' => $emp->password ?: Hash::make('password123'),
                            ]
                        );
                    }
                    $emp = null;
                    if ($userId && is_numeric($userId)) {
                        $emp = Employee::find($userId);
                    }
                    if (!$emp && $userId && is_string($userId)) {
                        $emp = Employee::where('employee_code', $userId)
                            ->orWhere('email', $userId)
                            ->orWhere('name', $userId)
                            ->first();
                    }
                    $nameInJwt = $payload['name'] ?? null;
                    if (!$emp && $nameInJwt && strtolower($nameInJwt) !== 'cashier') {
                        $emp = Employee::where('name', $nameInJwt)->first();
                    }
                    if ($emp) {
                        return User::firstOrCreate(
                            ['email' => $emp->email ?: "employee_{$emp->id}@restaurant.pos"],
                            [
                                'name'     => $emp->name,
                                'password' => $emp->password ?: Hash::make('password123'),
                            ]
                        );
                    }
                    if ($email && ($user = User::where('email', $email)->first())) {
                        return $user;
                    }
                    if ($userId && is_numeric($userId)) {
                        if ($user = User::find($userId)) {
                            return $user;
                        }
                    }
                }
            }
        }

        return null;
    }

    /**
     * Parse scheduled start time for employee with 15m grace period
     */
    protected function evaluatePunchInPunctuality(?Employee $emp, Carbon $now): array
    {
        $scheduledStart = Carbon::parse('09:00:00');
        $rawTiming = $emp ? ($emp->shift_timing ?? '') : '';

        if (!empty($rawTiming) && str_contains($rawTiming, '-')) {
            $parts = explode('-', $rawTiming);
            $cleanStart = preg_replace('/\(.*\)/', '', trim($parts[0]));
            try {
                $scheduledStart = Carbon::parse($cleanStart);
            } catch (\Throwable $e) {}
        }

        // Grace period: 15 minutes past start
        $graceDeadline = $scheduledStart->copy()->addMinutes(15);
        $isLate = $now->format('H:i') > $graceDeadline->format('H:i');

        return [
            'is_late'          => $isLate,
            'status'           => $isLate ? 'late' : 'active',
            'scheduled_start'  => $scheduledStart->format('h:i A'),
            'grace_deadline'   => $graceDeadline->format('h:i A'),
        ];
    }

    /**
     * Evaluate shift duration conditions upon Clock-Out / Logout
     * Conditions:
     * - Few Hours (< 2 hours)
     * - Half Day (2 - 5 hours)
     * - Late (if arrived late and completed day)
     * - Overtime (>= 9 hours)
     * - Full Day Present (5 - 9 hours on-time)
     */
    protected function evaluateDurationCondition(float $totalHours, bool $wasLateArrival): array
    {
        if ($totalHours < 2.0) {
            return [
                'status' => 'few_hours',
                'label'  => 'Few Hours Worked (< 2h)',
                'tag'    => 'Short Shift',
            ];
        }

        if ($totalHours < 5.0) {
            return [
                'status' => 'half_day',
                'label'  => 'Half Day (2h - 5h)',
                'tag'    => 'Half Day',
            ];
        }

        if ($wasLateArrival) {
            return [
                'status' => 'late',
                'label'  => 'Late Arrival (Completed Day)',
                'tag'    => 'Late Punch',
            ];
        }

        if ($totalHours >= 9.0) {
            return [
                'status' => 'overtime',
                'label'  => 'Overtime Shift (9h+)',
                'tag'    => 'Overtime',
            ];
        }

        return [
            'status' => 'present',
            'label'  => 'Full Day Present',
            'tag'    => 'Present',
        ];
    }

    /**
     * POST /api/shifts/clock-in
     * Creates or resumes an active shift and marks punctuality
     */
    public function clockIn(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (!$user) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Unauthenticated or staff not found.',
            ], 401);
        }

        $now = now();
        $emp = Employee::where('email', $user->email)
            ->orWhere('name', $user->name)
            ->orWhere('id', $user->id)
            ->first();

        $punctuality = $this->evaluatePunchInPunctuality($emp, $now);

        // Check if active shift already exists
        $activeShift = ShiftLog::where('user_id', $user->id)
            ->whereNull('clock_out')
            ->latest('clock_in')
            ->first();

        if ($activeShift) {
            return response()->json([
                'status'        => 'success',
                'message'       => 'Active shift resumed.',
                'resumed'       => true,
                'is_late'       => $punctuality['is_late'],
                'shift_status'  => $punctuality['status'],
                'shift'         => $activeShift->load('user'),
                'user_name'     => $user->name,
                'clock_in_time' => Carbon::parse($activeShift->clock_in)->format('h:i A'),
            ], 200);
        }

        // Create new ShiftLog
        $shift = ShiftLog::create([
            'user_id'  => $user->id,
            'clock_in' => $now,
        ]);

        // Keep employee_shifts and employee status synchronized
        if ($emp) {
            $emp->update(['status' => 'On Duty']);
            \Illuminate\Support\Facades\Cache::forget('api_employees_list');

            if (Schema::hasTable('employee_shifts')) {
                EmployeeShift::create([
                    'employee_id' => $emp->id,
                    'clock_in'    => $now,
                    'status'      => $punctuality['status'],
                ]);
            }

            if (Schema::hasTable('attendances') && Schema::hasColumn('attendances', 'date')) {
                Attendance::updateOrCreate(
                    [
                        'employee_id' => $emp->id,
                        'date'        => $now->toDateString(),
                    ],
                    [
                        'user_id'              => $user->id,
                        'scheduled_start_time' => Carbon::parse($punctuality['scheduled_start'])->format('H:i:s'),
                        'sign_in_time'         => $now,
                        'sign_out_time'        => null,
                        'status'               => $punctuality['is_late'] ? 'Late' : 'Present',
                        'leave_hours'          => 0.00,
                    ]
                );
            }
        }

        return response()->json([
            'status'        => 'success',
            'message'       => $punctuality['is_late'] ? 'Clocked in (Late Arrival recorded).' : 'Clocked in successfully (On-Time).',
            'resumed'       => false,
            'is_late'       => $punctuality['is_late'],
            'shift_status'  => $punctuality['status'],
            'shift'         => $shift->load('user'),
            'user_name'     => $user->name,
            'clock_in_time' => $now->format('h:i A'),
        ], 201);
    }

    /**
     * POST /api/shifts/clock-out
     * Clocks out active shift and calculates duration condition (Full Day, Half Day, Few Hours, Overtime)
     */
    public function clockOut(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (!$user) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Unauthenticated or user not found.',
            ], 401);
        }

        $activeShift = ShiftLog::where('user_id', $user->id)
            ->whereNull('clock_out')
            ->latest('clock_in')
            ->first();

        if (!$activeShift && $request->input('shift_id')) {
            $activeShift = ShiftLog::where('id', $request->input('shift_id'))
                ->whereNull('clock_out')
                ->first();
        }

        $emp = Employee::where('email', $user->email)
            ->orWhere('name', $user->name)
            ->orWhere('id', $user->id)
            ->first();

        $empShift = null;
        if ($emp && Schema::hasTable('employee_shifts')) {
            $empShift = EmployeeShift::where('employee_id', $emp->id)
                ->whereNull('clock_out')
                ->latest('clock_in')
                ->first();
        }

        if (!$activeShift && !$empShift) {
            $latest = ShiftLog::where('user_id', $user->id)->latest('clock_in')->first();
            return response()->json([
                'status'  => 'notice',
                'message' => 'No active open shift found for this employee.',
                'shift'   => $latest ? $latest->load('user') : null,
            ], 200);
        }

        $now = now();
        $clockInTime = $activeShift ? Carbon::parse($activeShift->clock_in) : Carbon::parse($empShift->clock_in);
        $durationMinutes = $request->input('duration_minutes')
            ? (int) $request->input('duration_minutes')
            : max(1, (int) $clockInTime->diffInMinutes($now));
        $totalHours = round($durationMinutes / 60, 2);

        $wasLateArrival = ($empShift && $empShift->status === 'late');
        $condition = $this->evaluateDurationCondition($totalHours, $wasLateArrival);

        if ($activeShift) {
            $activeShift->update([
                'clock_out'        => $now,
                'duration_minutes' => $durationMinutes,
            ]);
        }

        if ($empShift) {
            $empShift->update([
                'clock_out'   => $now,
                'total_hours' => $totalHours,
                'status'      => $condition['status'],
            ]);
        }

        if ($emp) {
            $emp->update(['status' => 'Off Duty']);
            \Illuminate\Support\Facades\Cache::forget('api_employees_list');

            if (Schema::hasTable('attendances') && Schema::hasColumn('attendances', 'date')) {
                $att = Attendance::where('employee_id', $emp->id)
                    ->where('date', $clockInTime->toDateString())
                    ->first();
                if ($att) {
                    $attStatus = match ($condition['status']) {
                        'half_day', 'few_hours' => 'Half Day',
                        'late'                  => 'Late',
                        default                 => 'Present',
                    };
                    $att->update([
                        'sign_out_time'      => $now,
                        'total_worked_hours' => $totalHours,
                        'status'             => $attStatus,
                        'leave_hours'        => $attStatus === 'Half Day' ? max(0, round(8.0 - $totalHours, 2)) : 0.00,
                    ]);
                }
            }
        }

        return response()->json([
            'status'            => 'success',
            'message'           => "Clocked out successfully. Condition: {$condition['label']}",
            'shift'             => $activeShift ? $activeShift->fresh()->load('user') : null,
            'duration_minutes'  => $durationMinutes,
            'total_hours'       => $totalHours,
            'attendance_status' => $condition['status'],
            'condition_label'   => $condition['label'],
            'tag'               => $condition['tag'],
            'user_name'         => $user->name,
            'clock_out_time'    => $now->format('h:i A'),
        ], 200);
    }

    /**
     * GET /api/attendance
     * Full attendance records evaluated across all operational staff
     */
    public function attendance(Request $request): JsonResponse
    {
        $shifts = EmployeeShift::with('employee')
            ->latest('clock_in')
            ->limit(100)
            ->get();

        $records = $shifts->map(function ($shift) {
            $emp = $shift->employee;
            $clockIn = Carbon::parse($shift->clock_in);
            $clockOut = $shift->clock_out ? Carbon::parse($shift->clock_out) : null;
            $hours = $shift->total_hours ?: ($clockOut ? round($clockIn->diffInMinutes($clockOut) / 60, 2) : round($clockIn->diffInMinutes(now()) / 60, 2));

            // Determine condition tag
            $status = $shift->status ?: 'present';
            $conditionLabel = 'Full Day';
            if ($status === 'half_day') $conditionLabel = 'Half Day (2h - 5h)';
            elseif ($status === 'few_hours') $conditionLabel = 'Few Hours (< 2h)';
            elseif ($status === 'late') $conditionLabel = 'Late Punch';
            elseif ($status === 'overtime') $conditionLabel = 'Overtime (9h+)';
            elseif ($status === 'active') $conditionLabel = 'Currently Active';

            return [
                'id'                => $shift->id,
                'employee_id'       => $shift->employee_id,
                'name'              => $emp ? $emp->name : 'Staff Member',
                'employee_code'     => $emp ? $emp->employee_code : "EMP-{$shift->employee_id}",
                'role'              => $emp ? $emp->role : 'Staff',
                'department'        => $emp ? $emp->department : 'Floor Operations',
                'date'              => $clockIn->format('Y-m-d'),
                'date_formatted'    => $clockIn->format('M d, Y'),
                'clock_in'          => $clockIn->format('h:i A'),
                'clock_out'         => $clockOut ? $clockOut->format('h:i A') : 'Active',
                'total_hours'       => $hours,
                'duration_text'     => "{$hours} hrs",
                'attendance_status' => $status,
                'condition_label'   => $conditionLabel,
                'is_active_now'     => empty($shift->clock_out),
            ];
        });

        return response()->json([
            'success' => true,
            'count'   => $records->count(),
            'records' => $records,
        ]);
    }

    /**
     * GET /api/attendance/summary
     * High-level summary of attendance conditions
     */
    public function attendanceSummary(Request $request): JsonResponse
    {
        $today = Carbon::today();
        $todayShifts = EmployeeShift::whereDate('clock_in', $today)->get();

        $totalPresent = $todayShifts->whereIn('status', ['present', 'active', 'overtime'])->count();
        $totalLate = $todayShifts->where('status', 'late')->count();
        $totalHalfDay = $todayShifts->where('status', 'half_day')->count();
        $totalFewHours = $todayShifts->where('status', 'few_hours')->count();
        $totalActive = $todayShifts->whereNull('clock_out')->count();

        $totalEmployees = Employee::whereRaw('LOWER(role) NOT LIKE ?', ['%manager%'])
            ->whereRaw('LOWER(role) NOT LIKE ?', ['%admin%'])
            ->count();

        $punctualityRate = ($totalPresent + $totalLate > 0)
            ? round(($totalPresent / max(1, $totalPresent + $totalLate)) * 100, 1)
            : 98.2;

        return response()->json([
            'success'          => true,
            'date'             => $today->format('Y-m-d'),
            'total_staff'      => $totalEmployees,
            'present'          => $totalPresent,
            'late'             => $totalLate,
            'half_day'         => $totalHalfDay,
            'few_hours'        => $totalFewHours,
            'active_on_floor'  => $totalActive,
            'punctuality_rate' => $punctualityRate,
        ]);
    }

    /**
     * GET /api/attendance/employee/{id}
     * Full 31-day attendance calendar strip for individual employee
     */
    public function employeeAttendance($id, Request $request): JsonResponse
    {
        $emp = Employee::findOrFail($id);
        $month = $request->input('month', now()->month);
        $year = $request->input('year', now()->year);

        $daysInMonth = Carbon::create($year, $month, 1)->daysInMonth;
        $shifts = EmployeeShift::where('employee_id', $emp->id)
            ->whereYear('clock_in', $year)
            ->whereMonth('clock_in', $month)
            ->get();

        $days = [];
        for ($d = 1; $d <= $daysInMonth; $d++) {
            $dt = Carbon::create($year, $month, $d);
            $dayNumStr = str_pad($d, 2, '0', STR_PAD_LEFT);
            $shift = $shifts->first(fn($s) => Carbon::parse($s->clock_in)->day === $d);

            if ($dt->isWeekend()) {
                $status = 'weekend';
                $note = 'Weekend (Rest Day)';
            } elseif ($shift) {
                $status = $shift->status ?: 'present';
                $note = ($status === 'half_day') ? 'Half Day Worked' : (($status === 'few_hours') ? 'Few Hours Worked' : (($status === 'late') ? 'Late Punch' : 'Present'));
            } elseif ($dt->isFuture()) {
                $status = 'scheduled';
                $note = 'Scheduled Shift';
            } else {
                $status = 'day_off';
                $note = 'Day Off / Leave';
            }

            $days[] = [
                'dayNum'    => $dayNumStr,
                'dateStr'   => $dt->format('M d'),
                'status'    => $status,
                'punchIn'   => $shift ? Carbon::parse($shift->clock_in)->format('h:i A') : null,
                'punchOut'  => $shift && $shift->clock_out ? Carbon::parse($shift->clock_out)->format('h:i A') : null,
                'hours'     => $shift ? ($shift->total_hours ? "{$shift->total_hours}h" : null) : null,
                'note'      => $note,
            ];
        }

        return response()->json([
            'success'  => true,
            'employee' => $emp,
            'month'    => Carbon::create($year, $month, 1)->format('F Y'),
            'days'     => $days,
        ]);
    }

    /**
     * GET /api/shifts/monthly
     */
    public function monthlyReport(Request $request): JsonResponse
    {
        try {
            $reqYear = $request->input('year', date('Y'));
            $reqMonth = $request->input('month', 'all');

            // 1. Take employees from the active Employee Management roster
            // (The 'not_deleted' global scope automatically filters out deleted employees)
            $employees = Employee::all()->filter(function ($e) {
                $role = strtolower(trim($e->role ?? ''));
                $name = strtolower(trim($e->name ?? ''));
                return $role !== 'admin' && $name !== 'system admin';
            })->values();

            // Map employees by their linked user IDs
            $empByUserId = [];
            foreach ($employees as $emp) {
                $userQuery = \App\Models\User::query();
                if ($emp->email) {
                    $userQuery->where('email', $emp->email);
                }
                if ($emp->name) {
                    $userQuery->orWhere('name', $emp->name);
                }
                $uIds = $userQuery->pluck('id')->toArray();
                foreach ($uIds as $uId) {
                    $empByUserId[$uId] = $emp;
                }
            }

            // 2. Fetch shift logs including active sessions (where clock_out is null)
            $shiftsQuery = ShiftLog::with('user');

            if ($reqYear && is_numeric($reqYear)) {
                $shiftsQuery->whereYear('clock_in', (int) $reqYear);
            }
            if ($reqMonth && $reqMonth !== 'all' && is_numeric($reqMonth)) {
                $shiftsQuery->whereMonth('clock_in', (int) $reqMonth);
            }

            $shifts = $shiftsQuery->orderBy('clock_in', 'desc')->get();

            // 3. Group and compute exact shift hours from login to logout
            $records = [];

            // If a specific month & year is requested, make sure every active employee has an entry
            if ($reqMonth && $reqMonth !== 'all' && is_numeric($reqMonth) && $reqYear && is_numeric($reqYear)) {
                $targetDate = Carbon::createFromDate((int)$reqYear, (int)$reqMonth, 1);
                foreach ($employees as $emp) {
                    $bucketKey = $emp->id . '_' . $targetDate->format('Y_m');
                    $records[$bucketKey] = [
                        'user_id'          => $emp->id,
                        'employee_id'      => $emp->id,
                        'user_name'        => $emp->name,
                        'user_email'       => $emp->email ?? '',
                        'role'             => $emp->role ?? 'Staff',
                        'month'            => $targetDate->format('F'),
                        'month_number'     => (int) $targetDate->format('n'),
                        'year'             => (int) $targetDate->format('Y'),
                        'year_month'       => $targetDate->format('Y-m'),
                        'duration_minutes' => 0,
                        'total_minutes'    => 0,
                        'total_hours'      => 0.0,
                        'shifts_count'     => 0,
                        'dates'            => [],
                        'has_open_shift'   => false,
                    ];
                }
            }

            foreach ($shifts as $s) {
                $emp = $empByUserId[$s->user_id] ?? null;
                if (!$emp && $s->user) {
                    $emp = $employees->first(function ($e) use ($s) {
                        return (
                            ($e->email && strtolower(trim($e->email)) === strtolower(trim($s->user->email ?? ''))) ||
                            ($e->name && strtolower(trim($e->name)) === strtolower(trim($s->user->name ?? '')))
                        );
                    });
                }

                // Skip non-employees (like system admin)
                if (!$emp) {
                    continue;
                }

                // Compute exact shift duration from login to logout (or current moment if currently active)
                $durationMins = 0;
                if ($s->duration_minutes !== null && (int)$s->duration_minutes > 0) {
                    $durationMins = (int) $s->duration_minutes;
                } elseif ($s->clock_in && $s->clock_out) {
                    $durationMins = max(1, (int) Carbon::parse($s->clock_in)->diffInMinutes(Carbon::parse($s->clock_out)));
                } elseif ($s->clock_in && !$s->clock_out) {
                    $cIn = Carbon::parse($s->clock_in);
                    if ($cIn->isToday()) {
                        $durationMins = max(1, (int) $cIn->diffInMinutes(now()));
                    } else {
                        $durationMins = 480;
                    }
                }

                $dt = Carbon::parse($s->clock_in);
                $bucketKey = $emp->id . '_' . $dt->format('Y_m');

                if (!isset($records[$bucketKey])) {
                    $records[$bucketKey] = [
                        'user_id'          => $s->user_id,
                        'employee_id'      => $emp->id,
                        'user_name'        => $emp->name,
                        'user_email'       => $emp->email ?? '',
                        'role'             => $emp->role ?? 'Staff',
                        'month'            => $dt->format('F'),
                        'month_number'     => (int) $dt->format('n'),
                        'year'             => (int) $dt->format('Y'),
                        'year_month'       => $dt->format('Y-m'),
                        'duration_minutes' => 0,
                        'total_minutes'    => 0,
                        'total_hours'      => 0.0,
                        'shifts_count'     => 0,
                        'dates'            => [],
                        'has_open_shift'   => false,
                    ];
                }

                $records[$bucketKey]['duration_minutes'] += $durationMins;
                $records[$bucketKey]['total_minutes'] += $durationMins;
                $records[$bucketKey]['shifts_count'] += 1;
                $records[$bucketKey]['dates'][] = $dt->toDateString();
                if ($s->clock_in && !$s->clock_out && Carbon::parse($s->clock_in)->isToday()) {
                    $records[$bucketKey]['has_open_shift'] = true;
                }
            }

            // Index employees by id for live duty status lookup
            $empById = $employees->keyBy('id');

            // Finalize totals, days count, and real shift status
            $finalList = collect($records)->map(function ($item) use ($empById) {
                $item['total_hours'] = round($item['duration_minutes'] / 60, 1);
                $item['days'] = count(array_unique($item['dates']));
                $emp = $empById->get($item['employee_id'] ?? $item['user_id']);
                $empStatusLower = strtolower(trim((string) ($emp->status ?? '')));
                $isActiveNow = !empty($item['has_open_shift']) || $empStatusLower === 'on duty' || $empStatusLower === 'active';
                $isOnBreak = $empStatusLower === 'on break' || $empStatusLower === 'break';

                if ($isOnBreak) {
                    $item['status'] = 'On Break';
                } elseif ($isActiveNow) {
                    $item['status'] = 'Active';
                } elseif ((int) ($item['shifts_count'] ?? 0) > 0) {
                    $item['status'] = 'Completed';
                } else {
                    $item['status'] = 'No Shifts';
                }
                $item['is_active_now'] = $isActiveNow;

                unset($item['dates'], $item['has_open_shift']);
                return $item;
            })->values();

            return response()->json($finalList);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('Error fetching monthly shifts: ' . $e->getMessage());
            return response()->json([], 200);
        }
    }

    /**
     * GET /api/shifts
     */
    public function index(): JsonResponse
    {
        try {
            $shifts = ShiftLog::with('user')->latest('clock_in')->get();
            $employees = Employee::all();
            $empByEmail = $employees->whereNotNull('email')->keyBy(function ($e) {
                return strtolower(trim($e->email));
            });
            $empByName = $employees->whereNotNull('name')->keyBy(function ($e) {
                return strtolower(trim($e->name));
            });
            $empById = $employees->keyBy('id');

            $enriched = $shifts->map(function ($shift) use ($empByEmail, $empByName, $empById) {
                $user = $shift->user;
                $userEmail = $user ? strtolower(trim($user->email ?? '')) : '';
                $userName = $user ? strtolower(trim($user->name ?? '')) : '';
                
                $emp = null;
                if ($userEmail && isset($empByEmail[$userEmail])) {
                    $emp = $empByEmail[$userEmail];
                } elseif ($userName && isset($empByName[$userName])) {
                    $emp = $empByName[$userName];
                } elseif ($user && isset($empById[$user->id])) {
                    $emp = $empById[$user->id];
                }

                return [
                    'id'               => $shift->id,
                    'user_id'          => $shift->user_id,
                    'employee_id'      => $emp ? $emp->id : $shift->user_id,
                    'cashier_name'     => $emp ? $emp->name : ($user ? $user->name : 'Staff Member'),
                    'cashier_email'    => $emp ? $emp->email : ($user ? $user->email : ''),
                    'cashier_role'     => $emp ? $emp->role : ($user ? $user->role : 'Staff'),
                    'clock_in'         => $shift->clock_in,
                    'clock_out'        => $shift->clock_out,
                    'duration_minutes' => $shift->duration_minutes,
                    'total_hours'      => $shift->total_hours,
                    'status'           => $shift->clock_out ? 'completed' : 'active',
                ];
            });

            return response()->json($enriched);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('Error fetching shifts: ' . $e->getMessage());
            return response()->json([], 200);
        }
    }
}
