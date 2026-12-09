<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ShiftLog extends Model
{
    use HasFactory;

    protected $table = 'shift_logs';

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'clock_in',
        'clock_out',
        'duration_minutes',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'clock_in'         => 'datetime',
            'clock_out'        => 'datetime',
            'duration_minutes' => 'integer',
        ];
    }

    /**
     * An optional virtual attribute for total hours worked.
     */
    protected $appends = ['total_hours'];

    public function getTotalHoursAttribute(): float
    {
        if ($this->duration_minutes !== null && $this->duration_minutes > 0) {
            return round($this->duration_minutes / 60, 2);
        }
        if ($this->clock_in && empty($this->clock_out)) {
            $clockInDate = Carbon::parse($this->clock_in);
            if ($clockInDate->isToday()) {
                // Active shift: dynamic elapsed time from terminal clock-in to now (capped at 8 hours / 480 mins)
                $elapsedMins = min(480, max(1, $clockInDate->diffInMinutes(now())));
                return round($elapsedMins / 60, 2);
            }
            // Older unclosed shift: cap to standard 8-hour workday so it never grows unboundedly
            return 8.0;
        }
        return 0.0;
    }

    /**
     * The user this shift belongs to.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
