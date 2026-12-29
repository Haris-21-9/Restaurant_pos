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
     * Resolve the active public base URL of this backend service without leaking localhost in production.
     */
    protected function resolveAppUrl(Request $request): string
    {
        $forwardedHost = trim((string) $request->header('x-forwarded-host', ''));
        $host = $forwardedHost !== '' ? $forwardedHost : $request->getHttpHost();

        if ($host !== '' && !str_starts_with($host, ':')) {
            $forwardedProto = strtolower(trim((string) $request->header('x-forwarded-proto', '')));
            $scheme = $forwardedProto !== '' ? $forwardedProto : ($request->isSecure() ? 'https' : 'http');
            if (str_ends_with($host, '.vercel.app') || getenv('VERCEL')) {
                $scheme = 'https';
            }
            return rtrim("{$scheme}://{$host}", '/');
        }

        $configured = rtrim((string) config('app.url', 'http://127.0.0.1:8000'), '/');
        if (getenv('VERCEL') && (str_contains($configured, 'localhost') || str_contains($configured, '127.0.0.1'))) {
            return 'https://restaurant-backend-iota.vercel.app';
        }
        return $configured;
    }

    /**
     * Rewrite legacy localhost/127.0.0.1 or missing /storage/branding paths to the active backend origin.
     */
    protected function normalizeAssetUrl(?string $url, string $appUrl, string $fallbackPath): string
    {
        $trimmed = trim((string) ($url ?? ''));
        if ($trimmed === '') {
            return $appUrl . $fallbackPath;
        }
        if (str_starts_with($trimmed, 'data:') || str_starts_with($trimmed, 'blob:')) {
            return $trimmed;
        }

        $path = $trimmed;
        if (preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?(/.*)?$#i', $trimmed, $matches)) {
            $path = $matches[3] ?? $fallbackPath;
        } elseif (str_starts_with($trimmed, 'http://') || str_starts_with($trimmed, 'https://')) {
            $parsedPath = parse_url($trimmed, PHP_URL_PATH) ?: '';
            if (str_starts_with($parsedPath, '/storage/branding/')) {
                $path = $parsedPath;
            } else {
                if (str_starts_with($appUrl, 'https://') && str_starts_with($trimmed, 'http://')) {
                    return 'https://' . substr($trimmed, 7);
                }
                return $trimmed;
            }
        }

        if (str_starts_with($path, '/storage/branding/')) {
            $relStoragePath = substr($path, strlen('/storage/'));
            if (!file_exists(storage_path('app/public/' . $relStoragePath))) {
                $isFavicon = str_contains(strtolower(basename($path)), 'favicon');
                return $appUrl . ($isFavicon ? '/api/branding/favicon' : '/api/branding/logo');
            }
        }

        if (str_starts_with($path, '/')) {
            return $appUrl . ($path !== '' ? $path : $fallbackPath);
        }

        return $trimmed;
    }

    /**
     * Encode an uploaded image file as a base64 data URI for persistent DB storage across serverless invocations.
     */
    protected function encodeUploadedFileToDataUri(\Illuminate\Http\UploadedFile $file): ?string
    {
        $realPath = $file->getRealPath();
        if (!$realPath || !is_readable($realPath)) {
            return null;
        }
        $bytes = @file_get_contents($realPath);
        if ($bytes === false || $bytes === '') {
            return null;
        }
        $ext = strtolower($file->getClientOriginalExtension() ?: '');
        $mimeMap = [
            'jfif' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'jpg'  => 'image/jpeg',
            'png'  => 'image/png',
            'webp' => 'image/webp',
            'gif'  => 'image/gif',
            'svg'  => 'image/svg+xml',
            'ico'  => 'image/x-icon',
        ];
        $mime = $mimeMap[$ext] ?? ($file->getMimeType() ?: 'image/png');
        return 'data:' . $mime . ';base64,' . base64_encode($bytes);
    }

    /**
     * Serve the current brand logo or favicon directly from DB-backed base64 data or committed static branding.
     */
    public function brandingAsset(string $type)
    {
        $isFavicon = $type === 'favicon';
        $dataKey = $isFavicon ? 'app_favicon_data' : 'app_logo_data';

        $corsHeaders = [
            'Access-Control-Allow-Origin' => '*',
            'Access-Control-Allow-Methods' => 'GET, HEAD, OPTIONS',
            'Access-Control-Allow-Headers' => '*',
            'Cache-Control' => 'public, max-age=3600',
        ];

        $dataUri = Cache::remember("branding_asset_{$type}", 60, function () use ($dataKey) {
            return Setting::get($dataKey);
        });

        if (is_string($dataUri) && preg_match('/^data:([^;]+);base64,(.+)$/', $dataUri, $matches)) {
            $binary = base64_decode($matches[2], true);
            if ($binary !== false) {
                return response($binary, 200, array_merge($corsHeaders, [
                    'Content-Type' => $matches[1],
                ]));
            }
        }

        $fallbackCandidates = $isFavicon
            ? [public_path('branding/favicon.jfif'), public_path('branding/favicon.ico'), public_path('favicon.ico')]
            : [public_path('branding/logo.jfif'), public_path('branding/logo.svg'), public_path('favicon.ico')];

        foreach ($fallbackCandidates as $filePath) {
            if (file_exists($filePath)) {
                $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
                $mime = match ($ext) {
                    'svg' => 'image/svg+xml',
                    'ico' => 'image/x-icon',
                    'png' => 'image/png',
                    'webp' => 'image/webp',
                    default => 'image/jpeg',
                };
                return response()->file($filePath, array_merge($corsHeaders, [
                    'Content-Type' => $mime,
                ]));
            }
        }

        abort(404);
    }

    /**
     * Return key-value object of all global settings.
     */
    public function index(Request $request)
    {
        // Cache for 30s to avoid repeated remote DB latency from multiple polling terminals
        $settings = Cache::remember('global_branding_settings', 30, function () {
            return Setting::getAllKeyValue();
        });

        // Strip large base64 blobs from JSON settings payload
        unset($settings['app_logo_data'], $settings['app_favicon_data']);

        $appUrl = $this->resolveAppUrl($request);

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

        $settings['app_logo'] = $this->normalizeAssetUrl(
            $settings['app_logo'] ?? '',
            $appUrl,
            '/branding/logo.jfif'
        );
        $settings['app_favicon'] = $this->normalizeAssetUrl(
            ($settings['app_favicon'] ?? '') !== '' ? $settings['app_favicon'] : $settings['app_logo'],
            $appUrl,
            '/branding/favicon.jfif'
        );
        $settings['manager_logo'] = $this->normalizeAssetUrl(
            ($settings['manager_logo'] ?? '') !== '' ? $settings['manager_logo'] : $settings['app_logo'],
            $appUrl,
            '/branding/logo.jfif'
        );

        // Full aliases so every frontend (POS, Kitchen, Login, Admin) receives matching keys
        $response = array_merge($settings, [
            'pos_brand_name'      => $settings['pos_brand_name'],
            'kitchen_brand_name'  => $settings['kitchen_brand_name'],
            'kds_brand_name'      => $settings['kitchen_brand_name'],
            'login_brand_name'    => $settings['login_brand_name'],
            'manager_brand_name'  => $settings['manager_brand_name'],
            'delivery_brand_name' => $settings['delivery_brand_name'],
            'manager_logo'        => $settings['manager_logo'],
            'logo_url'            => $settings['app_logo'],
            'logo'                => $settings['app_logo'],
            'restaurantLogo'      => $settings['app_logo'],
            'favicon_url'         => $settings['app_favicon'],
            'favicon'             => $settings['app_favicon'],
            'restaurant_name'     => $settings['app_name'],
            'restaurantName'      => $settings['app_name'],
            'name'                => $settings['app_name'],
        ]);

        return response()->json($response);
    }

    /**
     * Update global white-label settings and handle file uploads for logo/favicon.
     */
    public function update(Request $request)
    {
        $request->validate([
            'app_name'            => 'nullable|string|max:100',
            'pos_brand_name'      => 'nullable|string|max:100',
            'kitchen_brand_name'  => 'nullable|string|max:100',
            'login_brand_name'    => 'nullable|string|max:100',
            'manager_brand_name'  => 'nullable|string|max:100',
            'delivery_brand_name' => 'nullable|string|max:100',
            'manager_logo'        => 'nullable',
            'kds_brand_name'      => 'nullable|string|max:100',
            'app_logo'            => 'nullable',
            'app_favicon'         => 'nullable',
            'tax_rate'            => 'nullable|numeric|min:0|max:100',
            'currency'            => 'nullable|string|max:10',
            'restaurant_name'     => 'nullable|string|max:100',
        ]);

        $appUrl = $this->resolveAppUrl($request);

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

        $version = time();

        // Handle Main Logo File Upload or URL
        // Store image bytes in DB + relative /api/branding/logo path so local and Vercel never diverge
        if ($request->hasFile('app_logo')) {
            $file = $request->file('app_logo');
            $extension = $file->getClientOriginalExtension() ?: 'png';

            $dataUri = $this->encodeUploadedFileToDataUri($file);
            if ($dataUri !== null) {
                Setting::set('app_logo_data', $dataUri);
                if (!$request->hasFile('app_favicon')) {
                    Setting::set('app_favicon_data', $dataUri);
                }
            }

            try {
                $filename = 'logo_' . $version . '_' . uniqid() . '.' . $extension;
                $file->storeAs('branding', $filename, 'public');
            } catch (\Throwable $e) {
                // Ignore local filesystem write errors on read-only serverless environments
            }

            $relativeLogoPath = '/api/branding/logo?v=' . $version;
            Setting::set('app_logo', $relativeLogoPath);
            Setting::set('manager_logo', $relativeLogoPath);

            // Automatically sync logo as browser favicon unless user uploaded a separate favicon
            if (!$request->hasFile('app_favicon')) {
                Setting::set('app_favicon', '/api/branding/favicon?v=' . $version);
            }

            // Sync static files to POS and Login frontends directly on local dev
            $this->syncStaticBrandIcons($file->getRealPath(), $extension);
        } elseif ($request->filled('app_logo') && is_string($request->input('app_logo')) && filter_var($request->input('app_logo'), FILTER_VALIDATE_URL)) {
            $sanitizedLogo = $this->normalizeAssetUrl($request->input('app_logo'), $appUrl, '/branding/logo.jfif');
            Setting::set('app_logo', $sanitizedLogo);
            Setting::set('manager_logo', $sanitizedLogo);
            if (!$request->hasFile('app_favicon') && !$request->filled('app_favicon')) {
                Setting::set('app_favicon', $sanitizedLogo);
            }
        }

        // Handle Favicon File Upload or URL (if specifically provided)
        if ($request->hasFile('app_favicon')) {
            $file = $request->file('app_favicon');
            $extension = $file->getClientOriginalExtension() ?: 'ico';

            $dataUri = $this->encodeUploadedFileToDataUri($file);
            if ($dataUri !== null) {
                Setting::set('app_favicon_data', $dataUri);
            }

            try {
                $filename = 'favicon_' . $version . '_' . uniqid() . '.' . $extension;
                $file->storeAs('branding', $filename, 'public');
            } catch (\Throwable $e) {
                // Ignore local filesystem write errors on read-only serverless environments
            }

            Setting::set('app_favicon', '/api/branding/favicon?v=' . $version);
            $this->syncStaticBrandIcons($file->getRealPath(), $extension);
        } elseif ($request->filled('app_favicon') && is_string($request->input('app_favicon')) && filter_var($request->input('app_favicon'), FILTER_VALIDATE_URL)) {
            Setting::set('app_favicon', $this->normalizeAssetUrl($request->input('app_favicon'), $appUrl, '/branding/favicon.jfif'));
        }

        // Other supported settings
        if ($request->has('tax_rate') && $request->input('tax_rate') !== null) {
            Setting::set('tax_rate', (string) $request->input('tax_rate'));
        }
        if ($request->has('currency') && $request->input('currency') !== null) {
            Setting::set('currency', (string) $request->input('currency'));
        }

        // Invalidate settings & branding caches
        Cache::forget('global_branding_settings');
        Cache::forget('branding_asset_logo');
        Cache::forget('branding_asset_favicon');

        $allSettings = Setting::getAllKeyValue();
        unset($allSettings['app_logo_data'], $allSettings['app_favicon_data']);

        $allSettings['app_logo'] = $this->normalizeAssetUrl($allSettings['app_logo'] ?? '', $appUrl, '/branding/logo.jfif');
        $allSettings['app_favicon'] = $this->normalizeAssetUrl($allSettings['app_favicon'] ?? $allSettings['app_logo'], $appUrl, '/branding/favicon.jfif');
        $allSettings['manager_logo'] = $this->normalizeAssetUrl($allSettings['manager_logo'] ?? $allSettings['app_logo'], $appUrl, '/branding/logo.jfif');

        return response()->json([
            'message'             => 'Brand settings updated successfully',
            'settings'            => $allSettings,
            'app_logo'            => $allSettings['app_logo'],
            'app_favicon'         => $allSettings['app_favicon'],
            'logo_url'            => $allSettings['app_logo'],
            'favicon_url'         => $allSettings['app_favicon'],
            'pos_brand_name'      => $allSettings['pos_brand_name'] ?? '',
            'kitchen_brand_name'  => $allSettings['kitchen_brand_name'] ?? ($allSettings['kds_brand_name'] ?? ''),
            'kds_brand_name'      => $allSettings['kitchen_brand_name'] ?? ($allSettings['kds_brand_name'] ?? ''),
            'login_brand_name'    => $allSettings['login_brand_name'] ?? '',
            'manager_brand_name'  => $allSettings['manager_brand_name'] ?? ($allSettings['app_name'] ? $allSettings['app_name'] . ' Manager' : 'Multani Manager'),
            'delivery_brand_name' => $allSettings['delivery_brand_name'] ?? ($allSettings['app_name'] ? $allSettings['app_name'] . ' Delivery' : 'Multani Delivery'),
            'manager_logo'        => $allSettings['manager_logo'],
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
