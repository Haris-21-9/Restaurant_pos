<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ingredient extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'unit',
        'cost_per_unit',
        'stock_quantity',
        'reorder_threshold',
    ];

    protected $casts = [
        'cost_per_unit'     => 'float',
        'stock_quantity'    => 'float',
        'reorder_threshold' => 'float',
    ];

    public function recipes(): HasMany
    {
        return $this->hasMany(Recipe::class, 'ingredient_id');
    }
}
