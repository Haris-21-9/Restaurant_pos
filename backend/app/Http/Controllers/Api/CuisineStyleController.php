<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CuisineStyle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CuisineStyleController extends Controller
{
    /**
     * GET /api/cuisine-styles
     */
    public function index(): JsonResponse
    {
        return response()->json(
            CuisineStyle::withCount('products')->orderBy('name')->get()
        );
    }

    /**
     * POST /api/cuisine-styles
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:cuisine_styles,name',
        ]);

        $style = CuisineStyle::create([
            'name' => trim($validated['name']),
        ]);

        return response()->json($style, 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(CuisineStyle::with('products')->findOrFail($id));
    }

    public function destroy(string $id): JsonResponse
    {
        $style = CuisineStyle::find($id);
        if (!$style) {
            return response()->json(['message' => 'Cuisine style already removed or not found from database']);
        }
        $style->delete();
        return response()->json(['message' => 'Cuisine style deleted successfully']);
    }
}
