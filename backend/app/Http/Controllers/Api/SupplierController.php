<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Supplier::latest()->get());
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'company_name'   => 'required|string|max:255',
            'contact_person' => 'nullable|string|max:255',
            'phone'          => 'nullable|string|max:255',
            'email'          => 'nullable|string|max:255',
            'address'        => 'nullable|string',
            'category'       => 'nullable|string|max:255',
            'status'         => 'nullable|string|max:255',
        ]);

        $supplier = Supplier::create($validated);
        return response()->json($supplier, 201);
    }

    public function show(string $id): JsonResponse
    {
        return response()->json(Supplier::findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $supplier = Supplier::find($id);
        if (!$supplier) {
            return response()->json(['message' => 'Supplier already removed or not found from database']);
        }
        $supplier->update($request->only([
            'company_name',
            'contact_person',
            'phone',
            'email',
            'address',
            'category',
            'status',
        ]));
        return response()->json($supplier);
    }

    public function destroy(string $id): JsonResponse
    {
        $supplier = Supplier::find($id);
        if (!$supplier) {
            return response()->json(['message' => 'Supplier already removed or not found from database']);
        }
        $supplier->delete();
        return response()->json(['message' => 'Supplier deleted successfully from database']);
    }
}
