<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller as BaseController;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationController extends \App\Http\Controllers\Controller
{
    /**
     * GET /api/notifications
     * Fetch unread and recent system alerts for Manager & Supervisors.
     */
    public function index(Request $request): JsonResponse
    {
        try {
            // Seed initial notifications if table is empty
            $count = Notification::count();
            if ($count === 0) {
                $this->seedInitialNotifications();
            }

            $query = Notification::query()->orderBy('created_at', 'desc');

            // Optional type filter
            if ($request->has('type') && $request->input('type') !== 'all' && !empty($request->input('type'))) {
                $query->where('type', $request->input('type'));
            }

            // Optional read status filter
            if ($request->has('is_read') && $request->input('is_read') !== '') {
                $isRead = filter_var($request->input('is_read'), FILTER_VALIDATE_BOOLEAN);
                $query->where('is_read', $isRead);
            }

            $notifications = $query->limit(50)->get();
            $unreadCount = Notification::where('is_read', false)->count();

            $typeRows = Notification::select('type', DB::raw('count(*) as total'))
                ->groupBy('type')
                ->pluck('total', 'type')
                ->all();

            $countsByType = [
                'all'           => array_sum($typeRows) ?: $notifications->count(),
                'unread'        => $unreadCount,
                'order_delay'   => (int) ($typeRows['order_delay'] ?? 0),
                'kitchen_delay' => (int) ($typeRows['kitchen_delay'] ?? 0),
                'shift_alert'   => (int) ($typeRows['shift_alert'] ?? 0),
                'issue'         => (int) ($typeRows['issue'] ?? 0),
            ];

            return response()->json([
                'success'       => true,
                'unread_count'  => $unreadCount,
                'counts'        => $countsByType,
                'notifications' => $notifications,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch notifications: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * PATCH /api/notifications/{id}/read
     * Mark an alert as read.
     */
    public function markAsRead($id): JsonResponse
    {
        try {
            $notification = Notification::findOrFail($id);
            $notification->is_read = true;
            $notification->save();

            $unreadCount = Notification::where('is_read', false)->count();

            return response()->json([
                'success'      => true,
                'message'      => 'Notification marked as read',
                'notification' => $notification,
                'unread_count' => $unreadCount,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Notification not found or update failed',
            ], 404);
        }
    }

    /**
     * POST /api/notifications/mark-all-read
     * Mark all notifications as read.
     */
    public function markAllAsRead(): JsonResponse
    {
        try {
            Notification::where('is_read', false)->update(['is_read' => true]);

            return response()->json([
                'success'      => true,
                'message'      => 'All notifications marked as read',
                'unread_count' => 0,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to mark all as read: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * POST /api/notifications
     * Create a new notification alert (from POS, Kitchen KDS, or employee).
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title'       => 'required|string|max:255',
            'message'     => 'required|string',
            'type'        => 'required|string|in:order_delay,kitchen_delay,shift_alert,issue,stock_alert',
            'target_role' => 'nullable|string|max:50',
            'user_id'     => 'nullable|integer',
            'metadata'    => 'nullable|array',
        ]);

        $notification = Notification::create([
            'title'       => $validated['title'],
            'message'     => $validated['message'],
            'type'        => $validated['type'],
            'target_role' => $validated['target_role'] ?? 'manager',
            'user_id'     => $validated['user_id'] ?? null,
            'is_read'     => false,
            'metadata'    => $validated['metadata'] ?? null,
        ]);

        $unreadCount = Notification::where('is_read', false)->count();

        return response()->json([
            'success'      => true,
            'notification' => $notification,
            'unread_count' => $unreadCount,
        ], 201);
    }

    /**
     * Helper to seed realistic operational alerts for supervisor oversight.
     */
    private function seedInitialNotifications(): void
    {
        $seeds = [
            [
                'title'       => 'Kitchen Delay Warning: Ticket #ORD-1082',
                'message'     => 'Order #ORD-1082 (Table 04) exceeded 20-minute prep threshold at Grill station.',
                'type'        => 'order_delay',
                'target_role' => 'manager',
                'is_read'     => false,
                'metadata'    => ['order_number' => 'ORD-1082', 'table' => '04', 'station' => 'Grill'],
                'created_at'  => now()->subMinutes(8),
                'updated_at'  => now()->subMinutes(8),
            ],
            [
                'title'       => 'Floor Server Flagged Order Issue',
                'message'     => 'Server Sara K. flagged missing extra truffle aioli for Table 12 (#ORD-1080). Kitchen notified.',
                'type'        => 'issue',
                'target_role' => 'manager',
                'is_read'     => false,
                'metadata'    => ['order_number' => 'ORD-1080', 'server' => 'Sara K.'],
                'created_at'  => now()->subMinutes(25),
                'updated_at'  => now()->subMinutes(25),
            ],
            [
                'title'       => 'Staff Shift Clock-In Alert',
                'message'     => 'Zain Malik (Head Chef) clocked in for Evening Shift (16:00 - 00:00).',
                'type'        => 'shift_alert',
                'target_role' => 'manager',
                'is_read'     => false,
                'metadata'    => ['employee_code' => 'EMP-1002', 'name' => 'Zain Malik'],
                'created_at'  => now()->subMinutes(48),
                'updated_at'  => now()->subMinutes(48),
            ],
            [
                'title'       => 'Grill Prep Station Backlog',
                'message'     => '3 orders pending beyond 15m at Fryer & Grill. Supervisor intervention recommended.',
                'type'        => 'kitchen_delay',
                'target_role' => 'manager',
                'is_read'     => true,
                'metadata'    => ['station' => 'Grill & Fryer'],
                'created_at'  => now()->subHours(2),
                'updated_at'  => now()->subHours(2),
            ],
        ];

        foreach ($seeds as $seed) {
            Notification::create($seed);
        }
    }
}
