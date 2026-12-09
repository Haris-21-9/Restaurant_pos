<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Cache;

class SettingsController extends Controller
{
    /**
     * Return key-value object of all global settings.
     */
    public function index()
    {
        // Cache for 30s to avoid repeated remote DB latency from multiple polling terminals
        $settings = Cache::remember('global_branding_settings', 30, function () {
            return Setting::getAllKeyValue();
        });

        $appUrl = rtrim(config('app.url', 'http://127.0.0.1:8000'), '/');

        // Apply defaults if not set in DB
        if (!isset($settings['app_name']) || $settings['app_name'] === '') {
            $settings['app_name'] = 'Multani POS';
        }
        if (!isset($settings['restaurant_name']) || $settings['restaurant_name'] === '') {
            $settings['restaurant_name'] = $settings['app_name'];
        }
        if (!isset($settings['pos_brand_name']) || $settings['pos_brand_name'] === '') {
            $settings['pos_brand_name'] = 'Multani POS';
        }
        if (!isset($settings['kitchen_brand_name']) || $settings['kitchen_brand_name'] === '') {
            $settings['kitchen_brand_name'] = $settings['kds_brand_name'] ?? 'Multani Kitchen';
        }
        if (!isset($settings['kds_brand_name']) || $settings['kds_brand_name'] === '') {
            $settings['kds_brand_name'] = $settings['kitchen_brand_name'];
        }
        if (!isset($settings['login_brand_name']) || $settings['login_brand_name'] === '') {
            $settings['login_brand_name'] = ($settings['app_name'] ?? 'Multani POS') . ' Login';
        }
        if (!isset($settings['manager_brand_name']) || $settings['manager_brand_name'] === '') {
            $settings['manager_brand_name'] = ($settings['app_name'] ?? 'Multani POS') . ' Manager';
        }
        if (!isset($settings['delivery_brand_name']) || $settings['delivery_brand_name'] === '') {
            $settings['delivery_brand_name'] = ($settings['app_name'] ?? 'Multani POS') . ' Delivery';
        }
        if (!isset($settings['manager_logo']) || $settings['manager_logo'] === '') {
            $settings['manager_logo'] = $settings['app_logo'];
        }
        if (!isset($settings['app_logo']) || $settings['app_logo'] === '') {
            $settings['app_logo'] = $appUrl . '/storage/branding/logo.svg';
        }
        if (!isset($settings['app_favicon']) || $settings['app_favicon'] === '') {
            $settings['app_favicon'] = $settings['app_logo'];
        }

        // Full aliases so every frontend (POS, Kitchen, Login, Admin) receives matching keys
        $response = array_merge($settings, [
            'pos_brand_name'     => $settings['pos_brand_name'],
            'kitchen_brand_name' => $settings['kitchen_brand_name'],
            'kds_brand_name'     => $settings['kitchen_brand_name'],
            'login_brand_name'   => $settings['login_brand_name'],
            'manager_brand_name' => $settings['manager_brand_name'],
            'manager_logo'       => $settings['app_logo'],
            'logo_url'        => $settings['app_logo'],
            'logo'            => $settings['app_logo'],
            'restaurantLogo'  => $settings['app_logo'],
            'favicon_url'     => $settings['app_favicon'],
            'favicon'         => $settings['app_favicon'],
            'restaurant_name' => $settings['app_name'],
            'restaurantName'  => $settings['app_name'],
            'name'            => $settings['app_name'],
        ]);

        return response()->json($response);
    }

    /**
     * Update global white-label settings and handle file uploads for logo/favicon.
     */
    public function update(Request $request)
    {
        $request->validate([
            'app_name'           => 'nullable|string|max:100',
            'pos_brand_name'     => 'nullable|string|max:100',
            'kitchen_brand_name' => 'nullable|string|max:100',
            'login_brand_name'   => 'nullable|string|max:100',
            'manager_brand_name' => 'nullable|string|max:100',
            'delivery_brand_name' => 'nullable|string|max:100',
            'manager_logo'       => 'nullable',
            'kds_brand_name'     => 'nullable|string|max:100',
            'app_logo'       => 'nullable',
            'app_favicon'    => 'nullable',
            'tax_rate'       => 'nullable|numeric|min:0|max:100',
            'currency'       => 'nullable|string|max:10',
            'restaurant_name'=> 'nullable|string|max:100',
        ]);

        $appUrl = rtrim(config('app.url', 'http://127.0.0.1:8000'), '/');

        // Update Application Name & Restaurant Name
        if ($request->filled('app_name')) {
            Setting::set('app_name', $request->input('app_name'));
            Setting::set('restaurant_name', $request->input('app_name'));
        } elseif ($request->filled('restaurant_name')) {
            Setting::set('restaurant_name', $request->input('restaurant_name'));
        }

        // Terminal specific brand names
        if ($request->has('pos_brand_name')) {
            Setting::set('pos_brand_name', $request->input('pos_brand_name') ?: 'Multani POS');
        }
        $kitchenBrand = $request->input('kitchen_brand_name') ?? $request->input('kds_brand_name');
        if ($request->has('kitchen_brand_name') || $request->has('kds_brand_name')) {
            $kitchenVal = $kitchenBrand ?: 'Multani Kitchen';
            Setting::set('kitchen_brand_name', $kitchenVal);
            Setting::set('kds_brand_name', $kitchenVal);
        }

        if ($request->has('login_brand_name')) {
            Setting::set('login_brand_name', $request->input('login_brand_name') ?: ($request->input('app_name') ? $request->input('app_name') . ' Login' : 'Multani POS Login'));
        }

        if ($request->has('manager_brand_name')) {
            Setting::set('manager_brand_name', $request->input('manager_brand_name') ?: ($request->input('app_name') ? $request->input('app_name') . ' Manager' : 'Multani Manager'));
        }

        if ($request->has('delivery_brand_name')) {
            Setting::set('delivery_brand_name', $request->input('delivery_brand_name') ?: ($request->input('app_name') ? $request->input('app_name') . ' Delivery' : 'Multani Delivery'));
        }

        

        // Handle Main Logo File Upload or URL
        // When logo is added, sync it to browser logo (favicon) as well!
        if ($request->hasFile('app_logo')) {
            $file = $request->file('app_logo');
            $extension = $file->getClientOriginalExtension() ?: 'png';
            $filename = 'logo_' . time() . '_' . uniqid() . '.' . $extension;
            $path = $file->storeAs('branding', $filename, 'public');
            $logoUrl = $appUrl . '/storage/' . $path;
            Setting::set('app_logo', $logoUrl);
            Setting::set('manager_logo', $logoUrl);

            // Automatically sync logo as browser favicon unless user uploaded a separate favicon
            if (!$request->hasFile('app_favicon')) {
                Setting::set('app_favicon', $logoUrl);
            }

            // Sync static files to POS and Login frontends directly
            $this->syncStaticBrandIcons($file->getRealPath(), $extension);
        } elseif ($request->filled('app_logo') && is_string($request->input('app_logo')) && filter_var($request->input('app_logo'), FILTER_VALIDATE_URL)) {
            Setting::set('app_logo', $request->input('app_logo'));
            if (!$request->hasFile('app_favicon') && !$request->filled('app_favicon')) {
                Setting::set('app_favicon', $request->input('app_logo'));
            }
        }

        // Handle Favicon File Upload or URL (if specifically provided)
        if ($request->hasFile('app_favicon')) {
            $file = $request->file('app_favicon');
            $extension = $file->getClientOriginalExtension() ?: 'ico';
            $filename = 'favicon_' . time() . '_' . uniqid() . '.' . $extension;
            $path = $file->storeAs('branding', $filename, 'public');
            $faviconUrl = $appUrl . '/storage/' . $path;
            Setting::set('app_favicon', $faviconUrl);
            $this->syncStaticBrandIcons($file->getRealPath(), $extension);
        } elseif ($request->filled('app_favicon') && is_string($request->input('app_favicon')) && filter_var($request->input('app_favicon'), FILTER_VALIDATE_URL)) {
            Setting::set('app_favicon', $request->input('app_favicon'));
        }

        // Other supported settings
        if ($request->has('tax_rate') && $request->input('tax_rate') !== null) {
            Setting::set('tax_rate', (string) $request->input('tax_rate'));
        }
        if ($request->has('currency') && $request->input('currency') !== null) {
            Setting::set('currency', (string) $request->input('currency'));
        }

        // Invalidate settings cache
        Cache::forget('global_branding_settings');

        $allSettings = Setting::getAllKeyValue();

        return response()->json([
            'message'         => 'Brand settings updated successfully',
            'settings'        => $allSettings,
            'app_logo'        => $allSettings['app_logo'] ?? '',
            'app_favicon'     => $allSettings['app_favicon'] ?? '',
            'logo_url'        => $allSettings['app_logo'] ?? '',
            'favicon_url'     => $allSettings['app_favicon'] ?? '',
            'pos_brand_name'      => $allSettings['pos_brand_name'] ?? '',
            'kitchen_brand_name'  => $allSettings['kitchen_brand_name'] ?? ($allSettings['kds_brand_name'] ?? ''),
            'kds_brand_name'      => $allSettings['kitchen_brand_name'] ?? ($allSettings['kds_brand_name'] ?? ''),
            'login_brand_name'    => $allSettings['login_brand_name'] ?? '',
            'manager_brand_name'  => $allSettings['manager_brand_name'] ?? ($allSettings['app_name'] ? $allSettings['app_name'] . ' Manager' : 'Multani Manager'),
            'delivery_brand_name' => $allSettings['delivery_brand_name'] ?? ($allSettings['app_name'] ? $allSettings['app_name'] . ' Delivery' : 'Multani Delivery'),
            'manager_logo'        => $allSettings['manager_logo'] ?? ($allSettings['app_logo'] ?? ''),
            ...$allSettings
        ]);
    }

    /**
     * Copy newly uploaded logo to POS and Login static folders so Next.js static load never uses chef hat.
     */
    protected function syncStaticBrandIcons(string $sourcePath, string $extension)
    {
        try {
            $baseDir = dirname(base_path());
            $targets = [
                $baseDir . '/pos/app/favicon.ico',
                $baseDir . '/pos/public/favicon.ico',
                $baseDir . '/Kitchen/app/favicon.ico',
                $baseDir . '/Kitchen/public/favicon.ico',
                $baseDir . '/login/app/favicon.ico',
                $baseDir . '/login/public/favicon.ico',
                $baseDir . '/admin/public/favicon.ico',
                $baseDir . '/manager/app/favicon.ico',
                $baseDir . '/manager/public/favicon.ico',
            ];

            foreach ($targets as $target) {
                if (file_exists(dirname($target))) {
                    @copy($sourcePath, $target);
                }
            }

            // Also delete the Next.js static orange chef hat icon.svg if it exists in pos or Kitchen
            foreach ([$baseDir . '/pos/app/icon.svg', $baseDir . '/Kitchen/app/icon.svg'] as $iconSvg) {
                if (file_exists($iconSvg)) {
                    @unlink($iconSvg);
                }
            }
        } catch (\Throwable $e) {
            // Ignore filesystem copy errors on non-local environments
        }
    }
}
