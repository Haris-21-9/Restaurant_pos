<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\CuisineStyle;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(
            Product::with(['category', 'cuisineStyle', 'inventory'])->latest()->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'               => 'required|string|max:255',
            'sku'                => 'nullable|string|max:255',
            'price'              => 'required|numeric|min:0',
            'units_sold'         => 'nullable|integer|min:0',
            'category_id'        => 'nullable|exists:categories,id',
            'category_name'      => 'nullable|string|max:255',
            'cuisine_style_id'   => 'nullable|exists:cuisine_styles,id',
            'cuisine_style_name' => 'nullable|string|max:255',
            'description'        => 'nullable|string',
            'image_url'          => 'nullable|string',
            'stock'              => 'nullable|integer|min:0',
            'reorder_level'      => 'nullable|integer|min:0',
            'is_available'       => 'nullable|boolean',
        ]);

        // Auto-assign or auto-create category if category_name is passed
        $categoryId = $validated['category_id'] ?? null;
        if (!$categoryId && !empty($validated['category_name'])) {
            $cat = Category::firstOrCreate(['name' => trim($validated['category_name'])]);
            $categoryId = $cat->id;
        }

        // Auto-assign or auto-create cuisine style if cuisine_style_name is passed
        $cuisineStyleId = $validated['cuisine_style_id'] ?? null;
        if (!$cuisineStyleId && !empty($validated['cuisine_style_name'])) {
            $style = CuisineStyle::firstOrCreate(['name' => trim($validated['cuisine_style_name'])]);
            $cuisineStyleId = $style->id;
        }

        // Auto-generate SKU if omitted
        $sku = !empty($validated['sku']) ? $validated['sku'] : 'SKU-' . strtoupper(Str::random(6));

        $product = Product::create([
            'category_id'      => $categoryId,
            'cuisine_style_id' => $cuisineStyleId,
            'name'             => $validated['name'],
            'sku'              => $sku,
            'price'            => $validated['price'],
            'units_sold'       => $validated['units_sold'] ?? 0,
            'is_available'     => isset($validated['is_available']) ? (bool)$validated['is_available'] : true,
            'description'      => $validated['description'] ?? null,
            'image_url'        => $validated['image_url'] ?? null,
        ]);

        // Create initial stock in inventory table
        $initialStock = isset($validated['stock']) ? (int)$validated['stock'] : 0;
        $product->inventory()->create([
            'quantity_in_stock' => $initialStock,
            'reorder_level'     => $validated['reorder_level'] ?? 5,
        ]);

        return response()->json($product->load(['category', 'cuisineStyle', 'inventory']), 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(Product::with(['category', 'cuisineStyle', 'inventory'])->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json(['message' => 'Product already removed or not found from database']);
        }

        $updateData = $request->only([
            'name',
            'sku',
            'price',
            'units_sold',
            'category_id',
            'cuisine_style_id',
            'description',
            'image_url'
        ]);

        if ($request->has('is_available')) {
            $updateData['is_available'] = filter_var($request->input('is_available'), FILTER_VALIDATE_BOOLEAN);
        }

        $product->update($updateData);

        if ($request->has('stock')) {
            $product->inventory()->updateOrCreate(
                ['product_id' => $product->id],
                ['quantity_in_stock' => (int)$request->input('stock')]
            );
        }

        return response()->json($product->load(['category', 'cuisineStyle', 'inventory']));
    }

    public function destroy(string $id): JsonResponse
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json(['message' => 'Product already removed or not found from database']);
        }

        DB::transaction(function () use ($product) {
            // Delete related recipes where this product is the menu dish OR raw ingredient
            if (Schema::hasTable('recipes')) {
                DB::table('recipes')
                    ->where('product_id', $product->id)
                    ->orWhere('raw_ingredient_id', $product->id)
                    ->delete();
            }

            // Delete related inventory record
            if (Schema::hasTable('inventories')) {
                DB::table('inventories')->where('product_id', $product->id)->delete();
            }

            // Delete related order items
            if (Schema::hasTable('order_items')) {
                DB::table('order_items')->where('product_id', $product->id)->delete();
            }

            // Delete pricing rule pivots
            if (Schema::hasTable('pricing_rule_products')) {
                DB::table('pricing_rule_products')->where('product_id', $product->id)->delete();
            }

            $product->delete();
        });

        return response()->json(['message' => 'Product deleted successfully from database']);
    }
}
