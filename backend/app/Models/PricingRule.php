<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Carbon\Carbon;

class PricingRule extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'discount_percentage',
        'start_time',
        'end_time',
        'days_of_week',
        'is_active',
    ];

    protected $casts = [
        'discount_percentage' => 'float',
        'is_active'           => 'boolean',
    ];

    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class, 'pricing_rule_products');
    }

    public function isCurrentlyActive(): bool
    {
        if (!$this->is_active) {
            return false;
        }

        $now = Carbon::now();

        // Check days of week
        if (!empty($this->days_of_week)) {
            $days = is_array($this->days_of_week) ? $this->days_of_week : json_decode($this->days_of_week, true);
            if (is_array($days) && !empty($days)) {
                $todayShort = $now->format('D'); // Mon, Tue...
                if (!in_array($todayShort, $days)) {
                    return false;
                }
            }
        }

        // Check time of day
        if (!empty($this->start_time) && !empty($this->end_time)) {
            $currentTime = $now->format('H:i:s');
            if ($currentTime < $this->start_time || $currentTime > $this->end_time) {
                return false;
            }
        }

        return true;
    }
}
