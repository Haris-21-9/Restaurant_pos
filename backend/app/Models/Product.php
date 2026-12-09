<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'cuisine_style_id',
        'name',
        'sku',
        'price',
        'units_sold',
        'is_available',
        'is_raw_ingredient',
        'description',
        'image_url',
    ];

    protected $casts = [
        'price'             => 'float',
        'units_sold'        => 'integer',
        'is_available'      => 'boolean',
        'is_raw_ingredient' => 'boolean',
        'cuisine_style_id'  => 'integer',
        'category_id'      => 'integer',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function cuisineStyle(): BelongsTo
    {
        return $this->belongsTo(CuisineStyle::class, 'cuisine_style_id');
    }

    public function inventory(): HasOne
    {
        return $this->hasOne(Inventory::class);
    }

    public function recipes(): HasMany
    {
        return $this->hasMany(Recipe::class);
    }

    public function pricingRules(): BelongsToMany
    {
        return $this->belongsToMany(PricingRule::class, 'pricing_rule_products');
    }

    /**
     * Compute current batch capacity based on mapped ingredients
     */
    public function getCapacity(): int
    {
        $recipes = $this->recipes()->with('ingredient')->get();
        if ($recipes->isEmpty()) {
            return $this->inventory ? (int) $this->inventory->quantity_in_stock : 99;
        }

        $minPortions = PHP_INT_MAX;
        foreach ($recipes as $r) {
            $ing = $r->ingredient;
            if (!$ing) continue;
            $qtyReq = (float) ($r->quantity_required ?: $r->quantity_used ?: 1);
            if ($qtyReq <= 0) continue;
            $portions = floor($ing->stock_quantity / $qtyReq);
            if ($portions < $minPortions) {
                $minPortions = (int) $portions;
            }
        }

        return $minPortions === PHP_INT_MAX ? 0 : max(0, $minPortions);
    }
}
