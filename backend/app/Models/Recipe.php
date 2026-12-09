<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Recipe extends Model
{
    use HasFactory;

    protected $fillable = [
        'product_id',
        'ingredient_id',
        'raw_ingredient_id',
        'quantity_required',
        'quantity_used',
        'unit',
    ];

    protected $casts = [
        'quantity_required' => 'float',
        'quantity_used'     => 'float',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function ingredient(): BelongsTo
    {
        return $this->belongsTo(Ingredient::class, 'ingredient_id');
    }

    public function rawIngredient(): BelongsTo
    {
        return $this->belongsTo(Inventory::class, 'raw_ingredient_id');
    }
}
