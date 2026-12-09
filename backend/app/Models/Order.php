<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'cashier_id',
        'order_number',
        'table_number',
        'customer_name',
        'customer_phone',
        'customer_email',
        'delivery_address',
        'notes',
        'subtotal',
        'tax',
        'discount',
        'delivery_fee',
        'grand_total',
        'payment_method',
        'status',
    ];

    protected $appends = ['cashier_id'];

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function cashier()
    {
        return $this->belongsTo(User::class, 'cashier_id');
    }

    public function getCashierIdAttribute($value)
    {
        if ($value !== null) {
            return (int) $value;
        }

        // Check if attached in order_cashiers table
        if (isset($this->attributes['cashier_id']) && $this->attributes['cashier_id'] !== null) {
            return (int) $this->attributes['cashier_id'];
        }

        $row = DB::table('order_cashiers')->where('order_id', $this->id)->first();
        return $row ? (int) $row->cashier_id : null;
    }
}
