<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class EmployeeController extends Controller
{
    public function index(): JsonResponse
    {
        $employees = Cache::remember('api_employees_list', 15, function () {
            $leastPricesMap = json_decode(Setting::get('employee_least_prices', '{}'), true) ?: [];

            $allEmployees = Employee::latest()->get();

            $empIds = $allEmployees->pluck('id')->values()->all();

            // Fetch all users for case-insensitive lookup
            $users = \App\Models\User::select('id', 'name', 'email')->get();

            $userEmailToIds = [];
            $userNameToIds = [];
            $allUserIds = $empIds;

            foreach ($users as $u) {
                $uId = (int) $u->id;
                $allUserIds[] = $uId;
                if ($u->email) {
                    $eKey = strtolower(trim($u->email));
                    $userEmailToIds[$eKey][] = $uId;
                }
                if ($u->name) {
                    $nKey = strtolower(trim($u->name));
                    $userNameToIds[$nKey][] = $uId;
                }
            }
            $allUserIds = array_values(array_unique($allUserIds));

            // Single bulk query for shift logs
            $shiftLogsGrouped = \App\Models\ShiftLog::whereIn('user_id', $allUserIds)
                ->select('id', 'user_id', 'duration_minutes', 'clock_in', 'clock_out')
                ->get()
                ->groupBy('user_id');

            return $allEmployees->map(function ($emp) use ($leastPricesMap, $userEmailToIds, $userNameToIds, $shiftLogsGrouped) {
                $empEmail = strtolower(trim($emp->email ?? ''));
                $empName = strtolower(trim($emp->name ?? ''));
                $matchedUserIds = [];

                if ($empEmail && isset($userEmailToIds[$empEmail])) {
                    $matchedUserIds = array_merge($matchedUserIds, $userEmailToIds[$empEmail]);
                }
                if ($empName && isset($userNameToIds[$empName])) {
                    $matchedUserIds = array_merge($matchedUserIds, $userNameToIds[$empName]);
                }
                if (empty($matchedUserIds)) {
                    $matchedUserIds = [(int) $emp->id];
                }
                $matchedUserIds = array_unique($matchedUserIds);

                $shifts = collect();
                foreach ($matchedUserIds as $uId) {
                    if (isset($shiftLogsGrouped[$uId])) {
                        $shifts = $shifts->concat($shiftLogsGrouped[$uId]);
                    }
                }

                $totalMinutes = 0;
                $shiftDates = [];

                $isEmpOnDuty = strtolower(trim($emp->status ?? '')) === 'on duty';

                foreach ($shifts as $s) {
                    if ($s->duration_minutes && (int) $s->duration_minutes > 0) {
                        $totalMinutes += (int) $s->duration_minutes;
                    } elseif ($s->clock_in && !$s->clock_out) {
                        $clockIn = \Carbon\Carbon::parse($s->clock_in);
                        // An unclosed shift ONLY accumulates live minutes if the employee is currently marked On Duty today
                        if ($clockIn->isToday() && $isEmpOnDuty) {
                            $elapsed = max(1, (int) $clockIn->diffInMinutes(now()));
                            $totalMinutes += min(480, $elapsed); // Cap live shift at max 8 hours (480 mins)
                        }
                    }
                    if ($s->clock_in) {
                        $shiftDates[] = \Carbon\Carbon::parse($s->clock_in)->toDateString();
                    }
                }

                $uniqueDays = count(array_unique($shiftDates));
                $shiftHours = round($totalMinutes / 60, 2);

                $rawTiming = trim($emp->shift_timing ?? '');
                $hasAssignedSchedule = !empty($rawTiming) && !in_array(strtolower($rawTiming), ['no schedule', 'none', 'unscheduled']);
                $hasShiftRecords = $shifts->count() > 0;
                $hasSchedule = $hasAssignedSchedule || $hasShiftRecords;

                // Total days should be based strictly on actual days worked from login and logout shifts
                $days = $uniqueDays > 0 ? $uniqueDays : 0;
                if ($totalMinutes <= 0) {
                    $shiftHours = 0;
                    $totalMinutes = 0;
                }

                $hrs = floor($totalMinutes / 60);
                $mins = $totalMinutes % 60;
                $durationFormatted = '—';
                if ($totalMinutes > 0) {
                    if ($hrs > 0 && $mins > 0) {
                        $durationFormatted = "{$hrs} hrs {$mins} mins";
                    } elseif ($hrs > 0) {
                        $durationFormatted = "{$hrs} " . ($hrs == 1 ? "hr" : "hrs");
                    } else {
                        $durationFormatted = "{$mins} " . ($mins == 1 ? "min" : "mins");
                    }
                }

                $empIdStr = (string) $emp->id;
                $assignedLeastPrice = isset($leastPricesMap[$empIdStr])
                    ? (float) $leastPricesMap[$empIdStr]
                    : (isset($leastPricesMap[$emp->id]) ? (float) $leastPricesMap[$emp->id] : 45000.0);

                $empArray = $emp->toArray();
                $empArray['least_price_assigned'] = $assignedLeastPrice;
                $empArray['leastPriceAssigned'] = $assignedLeastPrice;
                $empArray['salary'] = $assignedLeastPrice;
                $empArray['shift_hours'] = $shiftHours;
                $empArray['shift_minutes'] = $totalMinutes;
                $empArray['shift_hours_part'] = (int) $hrs;
                $empArray['shift_minutes_part'] = (int) $mins;
                $empArray['shift_duration_formatted'] = $durationFormatted;
                $empArray['days'] = $days;
                $empArray['shifts_count'] = $shifts->count();
                $empArray['has_schedule'] = $hasSchedule;

                return $empArray;
            });
        });

        return response()->json($employees);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'                 => 'required|string|max:255',
            'email'                => 'nullable|string|max:255',
            'phone'                => 'nullable|string|max:255',
            'role'                 => 'nullable|string|max:255',
            'department'           => 'nullable|string|max:255',
            'shift_timing'         => 'nullable|string|max:255',
            'status'               => 'nullable|string|max:255',
            'employee_code'        => 'nullable|string|max:255',
            'password'             => 'nullable|string|max:255',
            'hourly_rate'          => 'nullable|numeric|min:0',
            'least_price_assigned' => 'nullable|numeric|min:0',
            'leastPriceAssigned'   => 'nullable|numeric|min:0',
            'salary'               => 'nullable|numeric|min:0',
        ]);

        $leastPriceInput = $request->input('least_price_assigned')
            ?? $request->input('leastPriceAssigned')
            ?? $request->input('salary');

        unset($validated['least_price_assigned'], $validated['leastPriceAssigned'], $validated['salary']);

        foreach (['email', 'phone', 'department', 'shift_timing', 'password'] as $field) {
            if (isset($validated[$field]) && is_string($validated[$field]) && trim($validated[$field]) === '') {
                $validated[$field] = null;
            }
        }

        if (empty($validated['role'])) {
            $validated['role'] = 'Staff';
        }
        if (empty($validated['status'])) {
            $validated['status'] = 'active';
        }
        if (!isset($validated['hourly_rate']) || $validated['hourly_rate'] === null) {
            $validated['hourly_rate'] = 0;
        }

        if (empty($validated['employee_code'])) {
            do {
                $code = 'EMP-' . strtoupper(Str::random(5));
            } while (Employee::where('employee_code', $code)->exists());
            $validated['employee_code'] = $code;
        }

        try {
            $employee = Employee::create($validated);

            $assignedPrice = $leastPriceInput !== null ? (float) $leastPriceInput : 45000.0;
            $leastPricesMap = json_decode(Setting::get('employee_least_prices', '{}'), true) ?: [];
            $leastPricesMap[(string) $employee->id] = $assignedPrice;
            Setting::set('employee_least_prices', json_encode($leastPricesMap));

            Cache::forget('api_employees_list');

            $resp = $employee->toArray();
            $resp['least_price_assigned'] = $assignedPrice;
            $resp['leastPriceAssigned'] = $assignedPrice;
            $resp['salary'] = $assignedPrice;

            return response()->json($resp, 201);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Failed to save employee: ' . $e->getMessage()
            ], 422);
        }
    }

    public function show(string $id): JsonResponse
    {
        $employee = Employee::findOrFail($id);
        $leastPricesMap = json_decode(Setting::get('employee_least_prices', '{}'), true) ?: [];
        $leastPrice = isset($leastPricesMap[(string) $id])
            ? (float) $leastPricesMap[(string) $id]
            : (isset($leastPricesMap[$id]) ? (float) $leastPricesMap[$id] : 45000.0);

        $resp = $employee->toArray();
        $resp['least_price_assigned'] = $leastPrice;
        $resp['leastPriceAssigned'] = $leastPrice;
        $resp['salary'] = $leastPrice;

        return response()->json($resp);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $employee = Employee::findOrFail($id);
        $data = $request->only([
            'name',
            'email',
            'phone',
            'role',
            'department',
            'shift_timing',
            'status',
            'employee_code',
            'password',
            'hourly_rate',
        ]);

        foreach (['email', 'phone', 'department', 'shift_timing'] as $field) {
            if (array_key_exists($field, $data) && is_string($data[$field]) && trim($data[$field]) === '') {
                $data[$field] = null;
            }
        }

        // Only update password if a new non-empty password was provided
        if (array_key_exists('password', $data)) {
            if ($data['password'] === null || (is_string($data['password']) && trim($data['password']) === '')) {
                unset($data['password']);
            }
        }

        $leastPriceInput = $request->input('least_price_assigned')
            ?? $request->input('leastPriceAssigned')
            ?? $request->input('salary');

        if ($leastPriceInput !== null) {
            $leastPricesMap = json_decode(Setting::get('employee_least_prices', '{}'), true) ?: [];
            $leastPricesMap[(string) $id] = (float) $leastPriceInput;
            Setting::set('employee_least_prices', json_encode($leastPricesMap));
        }

        try {
            $employee->update($data);

            $leastPricesMap = json_decode(Setting::get('employee_least_prices', '{}'), true) ?: [];
            $assignedPrice = isset($leastPricesMap[(string) $id])
                ? (float) $leastPricesMap[(string) $id]
                : (isset($leastPricesMap[$id]) ? (float) $leastPricesMap[$id] : 45000.0);

            Cache::forget('api_employees_list');

            $resp = $employee->toArray();
            $resp['least_price_assigned'] = $assignedPrice;
            $resp['leastPriceAssigned'] = $assignedPrice;
            $resp['salary'] = $assignedPrice;

            return response()->json($resp);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Failed to update employee: ' . $e->getMessage()
            ], 422);
        }
    }

    public function destroy(string $id): JsonResponse
    {
        $employee = Employee::withoutGlobalScope('not_deleted')->find($id);
        if (!$employee || $employee->status === 'deleted') {
            return response()->json(['message' => 'Employee already removed or not found from database']);
        }

        DB::transaction(function () use ($employee, $id) {
            // Soft-delete structure:
            // The database preserves the employee record and historical audit logs,
            // but marks status = 'deleted'. Due to the global scope 'not_deleted' on the Employee model,
            // the website immediately hides this employee across all pages (Employee Management, Shifts, Fleet, etc.).
            $employee->update(['status' => 'deleted']);

            $leastPricesMap = json_decode(Setting::get('employee_least_prices', '{}'), true) ?: [];
            unset($leastPricesMap[(string) $id], $leastPricesMap[$employee->id]);
            Setting::set('employee_least_prices', json_encode($leastPricesMap));
            Cache::forget('api_employees_list');
        });

        return response()->json(['message' => 'Employee deleted successfully from website']);
    }
}
