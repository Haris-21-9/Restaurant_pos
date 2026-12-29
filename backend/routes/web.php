<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Fallback direct storage route with full CORS headers for cross-origin assets (favicons, logos)
Route::options('/storage/{path}', function () {
    return response('', 200, [
        'Access-Control-Allow-Origin' => '*',
        'Access-Control-Allow-Methods' => 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers' => '*',
        'Access-Control-Max-Age' => '86400',
    ]);
})->where('path', '.*');

Route::get('/storage/{path}', function ($path) {
    $cleanPath = ltrim(str_replace('\\', '/', $path), '/');
    if (str_contains($cleanPath, '..')) {
        abort(404);
    }

    $corsHeaders = [
        'Access-Control-Allow-Origin' => '*',
        'Access-Control-Allow-Methods' => 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers' => '*',
        'Access-Control-Expose-Headers' => '*',
        'Cache-Control' => 'public, max-age=86400',
    ];

    $mimeTypes = [
        'jfif' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'jpg'  => 'image/jpeg',
        'png'  => 'image/png',
        'webp' => 'image/webp',
        'gif'  => 'image/gif',
        'svg'  => 'image/svg+xml',
        'ico'  => 'image/x-icon',
        'json' => 'application/json',
        'pdf'  => 'application/pdf',
    ];

    $candidates = [
        storage_path('app/public/' . $cleanPath),
        public_path($cleanPath),
        public_path('branding/' . basename($cleanPath)),
    ];

    foreach ($candidates as $candidate) {
        if (file_exists($candidate) && !is_dir($candidate)) {
            $ext = strtolower(pathinfo($candidate, PATHINFO_EXTENSION));
            $mimeType = $mimeTypes[$ext] ?? (function_exists('mime_content_type') ? mime_content_type($candidate) : 'application/octet-stream');
            return response()->file($candidate, array_merge($corsHeaders, [
                'Content-Type' => $mimeType,
            ]));
        }
    }

    // Serverless fallback: serve DB-stored branding image data or committed branding asset
    $filename = strtolower(basename($cleanPath));
    if (str_starts_with($cleanPath, 'branding/')) {
        $isFavicon = str_contains($filename, 'favicon');
        try {
            $dataUri = \App\Models\Setting::get($isFavicon ? 'app_favicon_data' : 'app_logo_data');
            if (is_string($dataUri) && preg_match('/^data:([^;]+);base64,(.+)$/', $dataUri, $matches)) {
                $binary = base64_decode($matches[2], true);
                if ($binary !== false) {
                    return response($binary, 200, array_merge($corsHeaders, [
                        'Content-Type' => $matches[1],
                    ]));
                }
            }
        } catch (\Throwable $e) {
            // Fall through to static branding file fallback
        }

        $fallbackFile = public_path($isFavicon ? 'branding/favicon.jfif' : 'branding/logo.jfif');
        if (!file_exists($fallbackFile)) {
            $fallbackFile = public_path($isFavicon ? 'branding/favicon.ico' : 'branding/logo.svg');
        }
        if (file_exists($fallbackFile)) {
            $ext = strtolower(pathinfo($fallbackFile, PATHINFO_EXTENSION));
            $mimeType = $mimeTypes[$ext] ?? 'image/jpeg';
            return response()->file($fallbackFile, array_merge($corsHeaders, [
                'Content-Type' => $mimeType,
            ]));
        }
    }

    abort(404);
})->where('path', '.*');
