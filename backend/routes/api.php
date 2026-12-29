<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ShiftController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CuisineStyleController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\ManagerTerminalController;
use App\Models\Recipe;
use Illuminate\Support\Facades\Route;

// --- Central Terminal Registry & Health Endpoint ---
Route::get('/health', function () {
    return response()->json([
        'status'    => 'ok',
        'service'   => 'restaurant-backend',
        'timestamp' => now()->toIso8601String(),
    ]);
});

Route::get('/terminals', function () {
    return response()->json([
        'backend'  => env('APP_URL', 'http://127.0.0.1:8000'),
        'terminals' => [
            'admin'    => env('ADMIN_URL', 'http://localhost:8080'),
            'delivery' => env('DELIVERY_URL', 'http://localhost:3002'),
            'kitchen'  => env('KITCHEN_URL', 'http://localhost:3001'),
            'login'    => env('LOGIN_URL', 'http://localhost:3005'),
            'manager'  => env('MANAGER_URL', 'http://localhost:3010'),
            'pos'      => env('POS_URL', 'http://localhost:3000'),
        ],
    ]);
});

// --- Authentication Gateway (Laravel Sanctum) ---
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
});

// --- Core POS & Catalog Endpoints ---
Route::apiResource('products', ProductController::class);
Route::apiResource('categories', CategoryController::class);
Route::get('/cuisine-styles', [CuisineStyleController::class, 'index']);
Route::post('/cuisine-styles', [CuisineStyleController::class, 'store']);
Route::delete('/cuisine-styles/{id}', [CuisineStyleController::class, 'destroy']);
Route::apiResource('inventory', InventoryController::class);
Route::apiResource('employees', EmployeeController::class);
Route::apiResource('suppliers', SupplierController::class);
Route::get('/orders/active', [OrderController::class, 'activeOrders']);
Route::patch('/orders/{id}/status', [OrderController::class, 'updateStatus']);
Route::apiResource('orders', OrderController::class);

// --- Employee Shift Tracking Endpoints for POS, Kitchen, Login & Admin ---
Route::get('/shifts', [ShiftController::class, 'index']);
Route::post('/shifts/clock-in', [ShiftController::class, 'clockIn']);
Route::post('/shifts/clock-out', [ShiftController::class, 'clockOut']);
Route::get('/shifts/monthly', [ShiftController::class, 'monthlyReport']);
Route::get('/attendance', [ShiftController::class, 'attendance']);
Route::get('/attendance/summary', [ShiftController::class, 'attendanceSummary']);
// ShiftController employee endpoint
Route::get('/shifts/employee/{id}', [ShiftController::class, 'employeeAttendance']);

// --- Attendance & Leave Tracking System (Laravel 11 API) ---
Route::post('/attendance/sign-in', [AttendanceController::class, 'signIn']);
Route::post('/attendance/sign-out', [AttendanceController::class, 'signOut']);
Route::post('/attendance/toggle-break', [AttendanceController::class, 'toggleBreak']);
Route::get('/attendance/employee/{id}', [AttendanceController::class, 'employeeAttendanceSheet']);
Route::post('/attendance/record-leave', [AttendanceController::class, 'recordLeave']);
Route::post('/attendance/evaluate-missed-shifts', [AttendanceController::class, 'evaluateMissedShifts']);

// --- Manager Terminal & Oversight Endpoints ---
Route::prefix('manager')->group(function () {
    Route::get('/attendance-summary', [AttendanceController::class, 'managerAttendanceSummary']);
    Route::get('/terminal', [ManagerTerminalController::class, 'stats']);
    Route::get('/terminal/stats', [ManagerTerminalController::class, 'stats']);
    Route::get('/terminal/floor-status', [ManagerTerminalController::class, 'floorStatus']);
    Route::get('/terminal/alerts', [ManagerTerminalController::class, 'alerts']);
});


// --- Admin Dashboard & Analytics API Endpoints ---
Route::prefix('admin')->group(function () {
    Route::get('/metrics', [AdminDashboardController::class, 'metrics']);
    Route::get('/revenue-chart', [AdminDashboardController::class, 'revenueChart']);
    Route::get('/trending-menu', [AdminDashboardController::class, 'trendingMenu']);
    Route::get('/menu-engineering', [AdminDashboardController::class, 'menuEngineering']);
    Route::get('/notifications', [AdminDashboardController::class, 'notifications']);
    Route::get('/recent-activity', [AdminDashboardController::class, 'recentActivity']);
        Route::post('/reset-revenue', [AdminDashboardController::class, 'resetRevenue']);
});

// --- Recipe Management Endpoints ---
Route::get('/recipes', function () {
    return response()->json(Recipe::with(['product', 'rawIngredient.product'])->get());
});
Route::post('/recipes', function (\Illuminate\Http\Request $request) {
    $validated = $request->validate([
        'product_id'        => 'required|exists:products,id',
        'raw_ingredient_id' => 'required',
        'quantity_used'     => 'required|numeric|min:0.01',
        'unit'              => 'nullable|string',
    ]);
    $recipe = Recipe::create($validated);
    return response()->json($recipe->load(['product', 'rawIngredient.product']), 201);
});
Route::delete('/recipes/{id}', function ($id) {
    Recipe::findOrFail($id)->delete();
    return response()->json(['message' => 'Recipe removed']);
});

// --- Global White-Label Settings Endpoints ---
Route::get('/settings', [SettingsController::class, 'index']);
Route::post('/settings', [SettingsController::class, 'update']);
Route::get('/branding/{type}', [SettingsController::class, 'brandingAsset'])->where('type', 'logo|favicon');
// --- Manager System Alert Notifications Endpoints ---
Route::get('/notifications', [NotificationController::class, 'index']);
Route::patch('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllAsRead']);
Route::post('/notifications', [NotificationController::class, 'store']);
