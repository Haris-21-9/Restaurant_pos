<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class InventoryController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Inventory::with('product.category')->latest()->get());
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_id'        => 'nullable|exists:products,id',
            'name'              => 'nullable|string|max:255',
            'category_name'     => 'nullable|string|max:255',
            'cost_price'        => 'nullable|numeric|min:0',
            'quantity_in_stock' => 'required|numeric|min:0',
            'reorder_level'     => 'nullable|integer|min:0',
        ]);

        $productId = $validated['product_id'] ?? null;
        if (!$productId && !empty($validated['name'])) {
            $catId = null;
            if (!empty($validated['category_name'])) {
                $cat = Category::firstOrCreate(['name' => trim($validated['category_name'])]);
                $catId = $cat->id;
            }
            $prod = Product::create([
                'name'              => trim($validated['name']),
                'sku'               => 'RAW-' . strtoupper(Str::random(5)),
                'price'             => $validated['cost_price'] ?? 0,
                'category_id'       => $catId,
                'is_available'      => false,
                'is_raw_ingredient' => true,
                'description'       => 'Raw Ingredient',
            ]);
            $productId = $prod->id;
        }

        if (!$productId) {
            return response()->json(['message' => 'Either product_id or raw ingredient name is required'], 422);
        }

        $inventory = Inventory::updateOrCreate(
            ['product_id' => $productId],
            [
                'quantity_in_stock' => $validated['quantity_in_stock'],
                'reorder_level'     => $validated['reorder_level'] ?? 5,
            ]
        );

        return response()->json($inventory->load('product.category'), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'quantity_in_stock' => 'required|numeric|min:0',
            'reorder_level'     => 'nullable|numeric|min:0',
        ]);

        $inventory = Inventory::find($id);
        if (!$inventory) {
            return response()->json(['message' => 'Inventory item already removed or not found from database']);
        }
        $inventory->quantity_in_stock = (float)$validated['quantity_in_stock'];
        if (isset($validated['reorder_level'])) {
            $inventory->reorder_level = (float)$validated['reorder_level'];
        }
        $inventory->save();

        return response()->json($inventory->load('product.category'));
    }

    public function destroy(string $id): JsonResponse
    {
        $inventory = Inventory::find($id);
        if (!$inventory) {
            return response()->json(['message' => 'Inventory item already removed or not found from database']);
        }

        DB::transaction(function () use ($inventory) {
            // Delete related recipes if this was mapped as raw ingredient
            if (Schema::hasTable('recipes')) {
                DB::table('recipes')
                    ->where('raw_ingredient_id', $inventory->id)
                    ->orWhere('ingredient_id', $inventory->id)
                    ->delete();
            }
            $inventory->delete();
        });

        return response()->json(['message' => 'Inventory record deleted successfully from database']);
    }
}
