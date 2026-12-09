<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    /**
     * Decode authenticated cashier/user from Sanctum or JWT bearer token.
     */
    protected function getAuthenticatedUser(Request $request): ?array
    {
        // 1. Direct Sanctum user
        if ($user = $request->user()) {
            $role = strtolower((string) ($user->role ?? 'cashier'));
            return [
                'id'       => (int) $user->id,
                'name'     => $user->name ?? null,
                'email'    => $user->email ?? null,
                'role'     => $role,
                'is_admin' => $role === 'admin' || (bool) ($user->admin ?? false),
            ];
        }

        // 2. Decode from Bearer token (JWT)
        $bearer = $request->bearerToken();
        if ($bearer && substr_count($bearer, '.') === 2) {
            $parts = explode('.', $bearer);
            $payloadJson = base64_decode(strtr($parts[1], '-_', '+/'));
            if ($payloadJson) {
                $payload = json_decode($payloadJson, true);
                if (is_array($payload) && (!empty($payload['sub']) || !empty($payload['id']))) {
                    $rawId = $payload['sub'] ?? $payload['id'];
                    $resolvedId = is_numeric($rawId) ? (int) $rawId : null;

                    if (!$resolvedId && !empty($payload['email']) && Schema::hasTable('users')) {
                        $userRow = DB::table('users')->where('email', strtolower(trim((string) $payload['email'])))->first();
                        if ($userRow) {
                            $resolvedId = (int) $userRow->id;
                        }
                    }

                    $role = strtolower((string) ($payload['role'] ?? 'cashier'));
                    $isAdmin = !empty($payload['admin']) || $role === 'admin';
                    if ($resolvedId) {
                        return [
                            'id'       => $resolvedId,
                            'name'     => $payload['name'] ?? null,
                            'email'    => $payload['email'] ?? null,
                            'role'     => $role,
                            'is_admin' => $isAdmin,
                        ];
                    }
                }
            }
        }

        // 3. Fallback header or request param
        if ($headerId = $request->header('X-Cashier-Id') ?? $request->input('cashier_id')) {
            return [
                'id'       => (int) $headerId,
                'name'     => null,
                'email'    => null,
                'role'     => 'cashier',
                'is_admin' => false,
            ];
        }

        return null;
    }

    /**
     * Build the base orders query with cashier join & safe COALESCE selection.
     */
    protected function baseOrdersQuery()
    {
        $hasCashierCol = Schema::hasColumn('orders', 'cashier_id');
        $hasOrderCashiers = Schema::hasTable('order_cashiers');

        $query = Order::with(['orderItems.product.cuisineStyle', 'orderItems.product.category'])
            ->latest('orders.created_at');

        if ($hasOrderCashiers && $hasCashierCol) {
            $query->leftJoin('order_cashiers', 'orders.id', '=', 'order_cashiers.order_id')
                ->leftJoin('users as cashiers', DB::raw('COALESCE(orders.cashier_id, order_cashiers.cashier_id)'), '=', 'cashiers.id')
                ->select(
                    'orders.*',
                    DB::raw('COALESCE(orders.cashier_id, order_cashiers.cashier_id) as cashier_id'),
                    'cashiers.name as cashier_name'
                );
        } elseif ($hasCashierCol) {
            $query->leftJoin('users as cashiers', 'orders.cashier_id', '=', 'cashiers.id')
                ->select('orders.*', 'cashiers.name as cashier_name');
        } elseif ($hasOrderCashiers) {
            $query->leftJoin('order_cashiers', 'orders.id', '=', 'order_cashiers.order_id')
                ->leftJoin('users as cashiers', 'order_cashiers.cashier_id', '=', 'cashiers.id')
                ->select('orders.*', 'order_cashiers.cashier_id', 'cashiers.name as cashier_name');
        }

        return $query;
    }

    public function index(Request $request): JsonResponse
    {
        $authUser = $this->getAuthenticatedUser($request);

        $isKitchenScope = ($authUser && in_array(strtolower($authUser['role'] ?? ''), ['kitchen', 'chef', 'cook', 'kds']))
            || $request->boolean('all_cashiers')
            || $request->query('scope') === 'kitchen'
            || $request->header('X-App-Scope') === 'kitchen';

        $hasCashierCol = Schema::hasColumn('orders', 'cashier_id');
        $hasOrderCashiers = Schema::hasTable('order_cashiers');

        $query = $this->baseOrdersQuery();

        // Scoping for Cashiers:
        // Cashiers only see their own pending/active orders unless the request is from Kitchen Display or Admin.
        if ($authUser && !$authUser['is_admin'] && !$isKitchenScope) {
            $cashierId = $authUser['id'];
            $query->where(function ($q) use ($cashierId, $hasCashierCol, $hasOrderCashiers) {
                if ($hasCashierCol && $hasOrderCashiers) {
                    $q->where('orders.cashier_id', $cashierId)
                      ->orWhere('order_cashiers.cashier_id', $cashierId);
                } elseif ($hasCashierCol) {
                    $q->where('orders.cashier_id', $cashierId);
                } elseif ($hasOrderCashiers) {
                    $q->where('order_cashiers.cashier_id', $cashierId);
                }
            });

            if (!$request->boolean('include_finished') && $request->query('status') !== 'all') {
                $query->whereNotIn('orders.status', ['Completed', 'Delivered', 'Cancelled', 'Void', 'Paid', 'Served']);
            }
        } elseif ($request->has('cashier_id') && $request->query('cashier_id') !== 'all') {
            $targetCashierId = (int) $request->query('cashier_id');
            $query->where(function ($q) use ($targetCashierId, $hasCashierCol, $hasOrderCashiers) {
                if ($hasCashierCol && $hasOrderCashiers) {
                    $q->where('orders.cashier_id', $targetCashierId)
                      ->orWhere('order_cashiers.cashier_id', $targetCashierId);
                } elseif ($hasCashierCol) {
                    $q->where('orders.cashier_id', $targetCashierId);
                } elseif ($hasOrderCashiers) {
                    $q->where('order_cashiers.cashier_id', $targetCashierId);
                }
            });
        }

        $orders = $query->get();
        return response()->json($orders);
    }

    /**
     * GET /api/orders/active
     * Dedicated active/pending orders endpoint scoped to the authenticated cashier (Admins see all).
     */
    public function activeOrders(Request $request): JsonResponse
    {
        $request->merge(['active_only' => true]);
        $authUser = $this->getAuthenticatedUser($request);
        $hasCashierCol = Schema::hasColumn('orders', 'cashier_id');
        $hasOrderCashiers = Schema::hasTable('order_cashiers');

        $query = $this->baseOrdersQuery()
            ->whereNotIn('orders.status', ['Completed', 'Delivered', 'Cancelled', 'Void', 'Paid', 'Served']);

        if ($authUser && !$authUser['is_admin']) {
            $cashierId = $authUser['id'];
            $query->where(function ($q) use ($cashierId, $hasCashierCol, $hasOrderCashiers) {
                if ($hasCashierCol && $hasOrderCashiers) {
                    $q->where('orders.cashier_id', $cashierId)
                      ->orWhere('order_cashiers.cashier_id', $cashierId);
                } elseif ($hasCashierCol) {
                    $q->where('orders.cashier_id', $cashierId);
                } elseif ($hasOrderCashiers) {
                    $q->where('order_cashiers.cashier_id', $cashierId);
                }
            });
        }

        return response()->json($query->get());
    }

    public function show(int $id): JsonResponse
    {
        $order = $this->baseOrdersQuery()->findOrFail($id);
        return response()->json($order);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'cashier_id'         => 'nullable|integer',
            'table_number'       => 'nullable|string|max:50',
            'customer_name'      => 'nullable|string|max:100',
            'customer_phone'     => 'nullable|string|max:50',
            'customer_email'     => 'nullable|email|max:100',
            'delivery_address'   => 'nullable|string|max:255',
            'notes'              => 'nullable|string|max:500',
            'subtotal'           => 'required|numeric|min:0',
            'tax'                => 'nullable|numeric|min:0',
            'discount'           => 'nullable|numeric|min:0',
            'delivery_fee'       => 'nullable|numeric|min:0',
            'grand_total'        => 'required|numeric|min:0',
            'payment_method'     => 'required|string',
            'status'             => 'nullable|string|max:50',
            'items'              => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity'   => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
        ]);

        $authUser = $this->getAuthenticatedUser($request);
        $cashierId = $authUser ? $authUser['id'] : ($validated['cashier_id'] ?? null);

        // Ensure user row exists in users table for foreign key constraint integrity
        if ($cashierId && Schema::hasTable('users')) {
            DB::table('users')->insertOrIgnore([
                'id'         => $cashierId,
                'name'       => $authUser['name'] ?? $request->input('cashier_name') ?? ('Cashier #' . $cashierId),
                'email'      => $authUser['email'] ?? ('cashier_' . $cashierId . '@restaurant.com'),
                'password'   => bcrypt('password123'),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $orderData = [
            'order_number'     => 'ORD-' . strtoupper(Str::random(6)),
            'table_number'     => $validated['table_number'] ?? null,
            'customer_name'    => $validated['customer_name'] ?? null,
            'customer_phone'   => $validated['customer_phone'] ?? null,
            'customer_email'   => $validated['customer_email'] ?? null,
            'delivery_address' => $validated['delivery_address'] ?? null,
            'notes'            => $validated['notes'] ?? null,
            'subtotal'         => $validated['subtotal'],
            'tax'              => $validated['tax'] ?? 0.00,
            'discount'         => $validated['discount'] ?? 0.00,
            'delivery_fee'     => $validated['delivery_fee'] ?? 0.00,
            'grand_total'      => $validated['grand_total'],
            'payment_method'   => $validated['payment_method'],
            'status'           => $validated['status'] ?? 'Pending',
        ];

        if ($cashierId && Schema::hasColumn('orders', 'cashier_id')) {
            $orderData['cashier_id'] = $cashierId;
        }

        $order = DB::transaction(function () use ($validated, $orderData, $cashierId) {
            $order = Order::create($orderData);

            // Save relationship in order_cashiers table
            if ($cashierId && Schema::hasTable('order_cashiers')) {
                DB::table('order_cashiers')->updateOrInsert(
                    ['order_id' => $order->id],
                    ['cashier_id' => $cashierId, 'created_at' => now(), 'updated_at' => now()]
                );
            }

            foreach ($validated['items'] as $item) {
                $order->orderItems()->create([
                    'product_id' => $item['product_id'],
                    'quantity'   => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                ]);

                Inventory::where('product_id', $item['product_id'])
                    ->decrement('quantity_in_stock', $item['quantity']);

                Product::where('id', $item['product_id'])->increment('units_sold', $item['quantity']);
            }

            return $order->load(['orderItems.product.cuisineStyle', 'orderItems.product.category']);
        });

        return response()->json([
            'message' => 'Order created successfully',
            'order'   => $order,
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $order = Order::find($id);
        if (!$order) {
            return response()->json(['message' => 'Order already removed or not found from database']);
        }

        $validated = $request->validate([
            'status'           => 'nullable|string|max:50',
            'notes'            => 'nullable|string|max:500',
            'table_number'     => 'nullable|string|max:50',
            'delivery_address' => 'nullable|string|max:255',
        ]);

        $order->update($validated);

        return response()->json([
            'message' => 'Order updated successfully',
            'order'   => $order->load(['orderItems.product.cuisineStyle', 'orderItems.product.category']),
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $order = Order::find($id);
        if (!$order) {
            return response()->json(['message' => 'Order not found or already removed from database'], 404);
        }

        $validated = $request->validate([
            'status'         => 'required|string|max:50',
            'payment_method' => 'nullable|string|max:50',
            'discount'       => 'nullable|numeric|min:0',
            'grand_total'    => 'nullable|numeric|min:0',
            'notes'          => 'nullable|string|max:500',
        ]);

        $updateData = ['status' => $validated['status']];
        if (isset($validated['payment_method'])) {
            $updateData['payment_method'] = $validated['payment_method'];
        }
        if (isset($validated['discount'])) {
            $updateData['discount'] = $validated['discount'];
        }
        if (isset($validated['grand_total'])) {
            $updateData['grand_total'] = $validated['grand_total'];
        }
        if (isset($validated['notes'])) {
            $updateData['notes'] = $validated['notes'];
        }

        $order->update($updateData);

        return response()->json([
            'message' => 'Order status updated successfully',
            'order'   => $order->load(['orderItems.product.cuisineStyle', 'orderItems.product.category']),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $order = Order::find($id);
        if (!$order) {
            return response()->json(['message' => 'Order already removed or not found from database']);
        }
        if (Schema::hasTable('order_cashiers')) {
            DB::table('order_cashiers')->where('order_id', $order->id)->delete();
        }
        $order->orderItems()->delete();
        $order->delete();
        return response()->json(['message' => 'Order deleted successfully']);
    }
}
