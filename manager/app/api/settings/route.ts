import { NextResponse } from 'next/server';
import { DEFAULT_BRAND_SETTINGS } from '@/lib/mockData';

// In-memory cache to prevent repetitive 8s timeouts when backend service is offline
let cachedSettings: Record<string, unknown> | null = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 20000; // 20 seconds cache

export async function GET() {
  const now = Date.now();
  if (cachedSettings && now - lastCacheTime < CACHE_TTL_MS) {
    return NextResponse.json(cachedSettings, {
      headers: {
        'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60',
      },
    });
  }

  const envBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
  const backendBase =
    envBackend && (!process.env.VERCEL || (!envBackend.includes('127.0.0.1') && !envBackend.includes('localhost')))
      ? envBackend
      : process.env.VERCEL
        ? 'https://restaurant-backend-iota.vercel.app'
        : 'http://127.0.0.1:8000';
  const targetUrl = `${backendBase.replace(/\/$/, '')}/api/settings`;

  try {
    // Fail-fast timeout: 600ms on localhost is plenty; never block for 8.0s
    const response = await fetch(targetUrl, {
      signal: AbortSignal.timeout(600),
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
    });

    if (response.ok) {
      const data = await response.json();
      const resolveAsset = (url?: string) => {
        if (!url) return '';
        const trimmed = url.trim();
        if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
          return trimmed;
        }
        const normalizedBase = backendBase.replace(/\/$/, '');
        const localMatch = trimmed.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i);
        if (localMatch) {
          return `${normalizedBase}${localMatch[3] || ''}`;
        }
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
          return normalizedBase.startsWith('https://') && trimmed.startsWith('http://')
            ? `https://${trimmed.slice(7)}`
            : trimmed;
        }
        const clean = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
        if (clean.startsWith('/storage/') || clean.startsWith('/api/branding/') || clean.startsWith('/branding/')) {
          return `${normalizedBase}${clean}`;
        }
        return clean;
      };

      const rawLogo =
        data.manager_logo ||
        data.logo_url ||
        data.app_logo ||
        data.logo ||
        data.restaurantLogo ||
        DEFAULT_BRAND_SETTINGS.logo_url;
      const resolvedLogo = resolveAsset(rawLogo) || '/favicon.ico';

      const rawFavicon =
        data.favicon_url ||
        data.app_favicon ||
        data.favicon ||
        rawLogo ||
        DEFAULT_BRAND_SETTINGS.favicon_url;
      const resolvedFavicon = resolveAsset(rawFavicon) || '/favicon.ico';

      const resolvedBrandName =
        data.restaurant_name ||
        data.restaurantName ||
        data.app_name ||
        data.name ||
        'Restaurant';

      const resolvedPosName = data.pos_brand_name || 'POS';
      const resolvedKitchenName = data.kitchen_brand_name || data.kds_brand_name || 'Kitchen';
      const resolvedManagerName = data.manager_brand_name || 'Manager';

      const finalSettings = {
        ...DEFAULT_BRAND_SETTINGS,
        ...data,
        restaurant_name: resolvedBrandName,
        app_name: resolvedBrandName,
        pos_brand_name: resolvedPosName,
        kitchen_brand_name: resolvedKitchenName,
        manager_brand_name: resolvedManagerName,
        manager_logo: resolvedLogo,
        logo_url: resolvedLogo,
        favicon_url: resolvedFavicon,
        app_favicon: resolvedFavicon,
        isBackendConnected: true,
      };

      cachedSettings = finalSettings;
      lastCacheTime = now;

      return NextResponse.json(finalSettings, {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      });
    }
  } catch {
    // Quiet fallback - avoid blocking or spamming timeout errors
  }

  const fallbackSettings = {
    ...DEFAULT_BRAND_SETTINGS,
    isBackendConnected: false,
  };

  cachedSettings = fallbackSettings;
  lastCacheTime = now;

  return NextResponse.json(fallbackSettings, {
    headers: {
      'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30',
    },
  });
}
