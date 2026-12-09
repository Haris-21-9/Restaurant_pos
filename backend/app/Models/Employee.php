<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Employee extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'employee_code',
        'name',
        'email',
        'phone',
        'role',
        'department',
        'shift_timing',
        'status',
        'password',
        'hourly_rate',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'hourly_rate' => 'decimal:2',
        ];
    }

    public function shifts(): HasMany
    {
        return $this->hasMany(EmployeeShift::class);
    }

    /**
     * Global scope to prevent deleted employees from showing anywhere on the website,
     * while preserving their records and audit history in the database.
     */
    protected static function booted(): void
    {
        static::addGlobalScope('not_deleted', function ($builder) {
            $builder->where('status', '!=', 'deleted');
        });
    }
}
