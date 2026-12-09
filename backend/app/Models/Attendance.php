<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Attendance extends Model
{
    use HasFactory;

    protected $table = 'attendances';

    protected $fillable = [
        'user_id',
        'employee_id',
        'date',
        'scheduled_start_time',
        'scheduled_end_time',
        'sign_in_time',
        'sign_out_time',
        'status',
        'leave_hours',
        'total_worked_hours',
        'notes',
    ];

    protected $casts = [
        'date' => 'date',
        'sign_in_time' => 'datetime',
        'sign_out_time' => 'datetime',
        'leave_hours' => 'decimal:2',
        'total_worked_hours' => 'decimal:2',
    ];

    /**
     * Associated user account.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Associated employee profile.
     */
    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class);
    }
}
