<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LoginHistory extends Model
{
    use HasFactory;

    protected $table = 'login_histories';

    protected $fillable = [
        'user_id',
        'role',
        'ip_address',
        'login_time',
    ];

    protected $casts = [
        'login_time' => 'datetime',
    ];
}

