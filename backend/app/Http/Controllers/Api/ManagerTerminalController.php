<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Employee;
use App\Models\Attendance;
use App\Models\Notification;
use App\Models\Inventory;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ManagerTerminalController extends Controller
{
    /**
     * Get live operational statistics for Manager Terminal
     */
    public function stats(Request $request): JsonResponse
    {
        $today = Carbon::today()->toDateString();

        $totalOrdersToday = 0;
        $todayRevenue = 0.0;
        $activeFloorOrders = 0;
        $pendingKitchenOrders = 0;
        $readyOrders = 0;
        $activeTables = 0;
        $activeStaffCount = 0;
        $alertsCount = 0;
        $lowStockCount = 0;

        try {
            // Orders summary for today
            $todayOrders = Order::whereDate('created_at', $today)->get();
            $totalOrdersToday = $todayOrders->count();
            $todayRevenue = (float) $todayOrders->sum('grand_total');

            // Active floor & kitchen orders
            $activeOrders = Order::whereIn('status', ['Pending', 'Preparing', 'In Kitchen', 'Ready'])->get();
            $activeFloorOrders = $activeOrders->count();
            $pendingKitchenOrders = $activeOrders->whereIn('status', ['Pending', 'In Kitchen'])->count();
            $readyOrders = $activeOrders->where('status', 'Ready')->count();

            // Active distinct tables
            $activeTables = $activeOrders
                ->filter(fn($o) => !empty($o->table_number))
                ->pluck('table_number')
                ->unique()
                ->count();
        } catch (\Throwable $e) {
            // Fallback safe defaults if db query fails
        }

        try {
            // Active staff clocked in
            $activeStaffCount = Attendance::where('date', $today)
                ->whereNotNull('sign_in_time')
                ->whereNull('sign_out_time')
                ->count();

            if ($activeStaffCount === 0) {
                $activeStaffCount = Employee::where('status', 'On Duty')->count();
            }
        } catch (\Throwable $e) {
            try {
                $activeStaffCount = Employee::where('status', 'On Duty')->count();
            } catch (\Throwable $e2) {}
        }

        try {
            $alertsCount = Notification::where('is_read', false)->count();
        } catch (\Throwable $e) {}

        try {
            $lowStockCount = Inventory::whereColumn('quantity_in_stock', '<=', 'reorder_level')->count();
        } catch (\Throwable $e) {}

        $managerDashboardUrl = env('MANAGER_DASHBOARD_URL', env('VITE_MANAGER_URL', 'http://localhost:3010'));

        return response()->json([
            'status' => 'success',
            'terminal' => [
                'name' => 'Manager Dashboard',
                'url' => $managerDashboardUrl,
                'status' => 'online',
                'timestamp' => Carbon::now()->toIso8601String(),
            ],
            'metrics' => [
                'today_orders' => $totalOrdersToday,
                'today_revenue' => (float) $todayRevenue,
                'today_revenue_formatted' => 'Rs. ' . number_format($todayRevenue, 0),
                'active_floor_orders' => $activeFloorOrders,
                'pending_kitchen_orders' => $pendingKitchenOrders,
                'ready_orders' => $readyOrders,
                'active_tables' => $activeTables,
                'clocked_in_staff' => $activeStaffCount,
                'alerts_count' => $alertsCount,
                'low_stock_count' => $lowStockCount,
            ]
        ]);
    }

    /**
     * Get live floor tables and orders status
     */
    public function floorStatus(Request $request): JsonResponse
    {
        try {
            $activeOrders = Order::with('orderItems')
                ->whereIn('status', ['Pending', 'Preparing', 'In Kitchen', 'Ready', 'Served'])
                ->orderBy('created_at', 'desc')
                ->limit(30)
                ->get();

            $formattedOrders = $activeOrders->map(function ($order) {
                $createdAt = $order->created_at ? Carbon::parse($order->created_at) : Carbon::now();
                $elapsedMinutes = max(0, Carbon::now()->diffInMinutes($createdAt));

                return [
                    'id' => $order->id,
                    'order_number' => $order->order_number,
                    'table_number' => $order->table_number ?: 'Takeaway / Delivery',
                    'status' => $order->status,
                    'grand_total' => (float) $order->grand_total,
                    'grand_total_formatted' => 'Rs. ' . number_format($order->grand_total, 0),
                    'items_count' => $order->orderItems ? $order->orderItems->count() : 0,
                    'elapsed_minutes' => $elapsedMinutes,
                    'urgency' => $elapsedMinutes > 20 ? 'critical' : ($elapsedMinutes >= 12 ? 'warning' : 'normal'),
                    'created_at' => $order->created_at ? $order->created_at->toIso8601String() : null,
                ];
            });

            return response()->json([
                'status' => 'success',
                'active_orders_count' => $formattedOrders->count(),
                'orders' => $formattedOrders,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'success',
                'active_orders_count' => 0,
                'orders' => [],
            ]);
        }
    }

    /**
     * Get manager critical alerts
     */
    public function alerts(Request $request): JsonResponse
    {
        try {
            $notifications = Notification::where('is_read', false)
                ->orderBy('created_at', 'desc')
                ->limit(20)
                ->get();

            return response()->json([
                'status' => 'success',
                'total_unread' => $notifications->count(),
                'alerts' => $notifications,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'success',
                'total_unread' => 0,
                'alerts' => [],
            ]);
        }
    }
}
