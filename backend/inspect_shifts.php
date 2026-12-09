<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "=== EMPLOYEES ===\n";
foreach (\App\Models\Employee::all() as $e) {
    echo "ID: {$e->id} | Code: {$e->employee_code} | Name: {$e->name} | Email: {$e->email} | Role: {$e->role} | Status: {$e->status}\n";
}

echo "\n=== USERS ===\n";
foreach (\App\Models\User::all() as $u) {
    echo "ID: {$u->id} | Name: {$u->name} | Email: {$u->email}\n";
}

echo "\n=== SHIFT LOGS ===\n";
foreach (\App\Models\ShiftLog::all() as $s) {
    echo "ID: {$s->id} | UserID: {$s->user_id} | In: {$s->clock_in} | Out: {$s->clock_out} | DurationMins: {$s->duration_minutes} | Status: {$s->status}\n";
}

if (\Illuminate\Support\Facades\Schema::hasTable('attendances')) {
    echo "\n=== ATTENDANCES ===\n";
    foreach (\Illuminate\Support\Facades\DB::table('attendances')->get() as $a) {
        echo "ID: {$a->id} | EmpID: " . ($a->employee_id ?? 'null') . " | UserID: " . ($a->user_id ?? 'null') . " | Date: {$a->date} | In: {$a->sign_in_time} | Out: {$a->sign_out_time} | Hours: " . ($a->total_worked_hours ?? 'null') . "\n";
    }
}
