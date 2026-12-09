<?php

/**
 * Vercel Serverless PHP Entrypoint for Laravel Backend.
 * Ensures writable /tmp cache & view paths on read-only Vercel filesystems.
 */
if (getenv('VERCEL')) {
    $tmpStorage = '/tmp/storage';
    foreach ([
        $tmpStorage,
        "$tmpStorage/framework",
        "$tmpStorage/framework/views",
        "$tmpStorage/framework/cache",
        "$tmpStorage/framework/sessions",
        "$tmpStorage/logs",
        '/tmp/bootstrap/cache',
    ] as $dir) {
        if (!is_dir($dir)) {
            @mkdir($dir, 0777, true);
        }
    }

    $_ENV['VIEW_COMPILED_PATH'] = $_SERVER['VIEW_COMPILED_PATH'] = "$tmpStorage/framework/views";
    $_ENV['APP_CONFIG_CACHE'] = $_SERVER['APP_CONFIG_CACHE'] = '/tmp/bootstrap/cache/config.php';
    $_ENV['APP_ROUTES_CACHE'] = $_SERVER['APP_ROUTES_CACHE'] = '/tmp/bootstrap/cache/routes-v7.php';
    $_ENV['APP_SERVICES_CACHE'] = $_SERVER['APP_SERVICES_CACHE'] = '/tmp/bootstrap/cache/services.php';
    $_ENV['APP_PACKAGES_CACHE'] = $_SERVER['APP_PACKAGES_CACHE'] = '/tmp/bootstrap/cache/packages.php';
    $_ENV['APP_EVENTS_CACHE'] = $_SERVER['APP_EVENTS_CACHE'] = '/tmp/bootstrap/cache/events.php';

    if (!getenv('LOG_CHANNEL')) {
        putenv('LOG_CHANNEL=stderr');
        $_ENV['LOG_CHANNEL'] = $_SERVER['LOG_CHANNEL'] = 'stderr';
    }
    if (!getenv('CACHE_STORE')) {
        putenv('CACHE_STORE=array');
        $_ENV['CACHE_STORE'] = $_SERVER['CACHE_STORE'] = 'array';
    }
    if (!getenv('SESSION_DRIVER')) {
        putenv('SESSION_DRIVER=cookie');
        $_ENV['SESSION_DRIVER'] = $_SERVER['SESSION_DRIVER'] = 'cookie';
    }
    // Vercel mounts this entrypoint at /api/index.php, causing Symfony to strip "/api"
    // from "/api/*" URLs via SCRIPT_NAME baseUrl detection. Normalize to root /index.php.
    $_SERVER['SCRIPT_NAME'] = '/index.php';
    $_SERVER['PHP_SELF'] = '/index.php';
    $_SERVER['SCRIPT_FILENAME'] = __DIR__ . '/../public/index.php';
}

require __DIR__ . '/../public/index.php';
