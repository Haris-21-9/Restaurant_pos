'use client';

import { useEffect } from 'react';
import useSWR from 'swr';

export interface GlobalSettings {
  app_name?: string;
  app_logo?: string;
  app_favicon?: string;
  logo_url?: string;
  favicon_url?: string;
  logo?: string;
  favicon?: string;
  restaurantLogo?: string;
  tax_rate?: string | number;
  currency?: string;
  restaurant_name?: string;
  login_brand_name?: string;
  [key: string]: unknown;
}

export const DEFAULT_SETTINGS: GlobalSettings = {
  app_name: '',
  restaurant_name: '',
  pos_brand_name: '',
  kitchen_brand_name: '',
  login_brand_name: '',
  app_logo: '/logo.svg',
  app_favicon: '/logo.svg',
};

export const SETTINGS_API = '/api/settings';

function getLoginBackendOrigin(): string {
  const envBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
  const isVercel =
    typeof window !== 'undefined'
      ? window.location.hostname.endsWith('.vercel.app')
      : Boolean(process.env.VERCEL);
  if (envBackend && (!isVercel || (!envBackend.includes('127.0.0.1') && !envBackend.includes('localhost')))) {
    return envBackend.replace(/\/+$/, '');
  }
  return isVercel
    ? 'https://restaurant-backend-iota.vercel.app'
    : 'http://127.0.0.1:8000';
}

/**
 * Resolves relative /storage or /api/branding paths and rewrites legacy localhost URLs to the active backend origin
 */
export function resolveBrandAssetUrl(url?: unknown): string {
  if (typeof url !== 'string' || !url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;

  const backendOrigin = getLoginBackendOrigin();
  const localMatch = trimmed.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i);
  if (localMatch) {
    return `${backendOrigin}${localMatch[3] || ''}`;
  }
  if (trimmed.startsWith('/storage/') || trimmed.startsWith('/api/branding/') || trimmed.startsWith('/branding/')) {
    return `${backendOrigin}${trimmed}`;
  }
  if (typeof window !== 'undefined' && window.location.protocol === 'https:' && trimmed.startsWith('http://')) {
    return `https://${trimmed.slice(7)}`;
  }
  return trimmed;
}

const fetcher = async (url: string): Promise<GlobalSettings> => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Backend offline / slow: gracefully fall back to default settings
  }
  return DEFAULT_SETTINGS;
};

let lastAppliedTitle = '';
let lastAppliedFavicon = '';

/**
 * STEP 2: Dynamically updates the browser metadata (title and favicon) safely
 */
export function updateBrowserMetadata(settings: GlobalSettings) {
  if (typeof window === 'undefined') return;

  const appName = settings.app_name || settings.restaurant_name || '';
  const loginBrand = (settings.login_brand_name as string)?.trim() || appName;
  const newTitle = loginBrand || 'Staff Login';

  // Update browser tab title
  if (newTitle && document.title !== newTitle) {
    document.title = newTitle;
    lastAppliedTitle = newTitle;
  }

  // Find the <link rel="icon"> element in the document head and safely update its href
  const rawFavicon = settings.app_favicon || settings.app_logo;
  if (rawFavicon) {
    const faviconUrl = resolveBrandAssetUrl(rawFavicon);
    if (faviconUrl && faviconUrl !== lastAppliedFavicon) {
      lastAppliedFavicon = faviconUrl;

      // Defer slightly outside React 19 reconciliation/Fast Refresh cycle
      setTimeout(() => {
        try {
          const links = document.querySelectorAll<HTMLLinkElement>(
            "link[rel*='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']"
          );
          if (links.length > 0) {
            links.forEach((link) => {
              if (link && link.href !== faviconUrl) {
                link.href = faviconUrl;
              }
            });
          } else {
            const iconLink = document.createElement('link');
            iconLink.rel = 'icon';
            iconLink.href = faviconUrl;
            document.head.appendChild(iconLink);
          }
        } catch (_) {}
      }, 50);

      try {
        localStorage.setItem('website-brand-favicon', faviconUrl);
        if (loginBrand) {
          localStorage.setItem('website-login-brand', loginBrand);
        }
        if (appName) {
          localStorage.setItem('website-brand-name', appName);
        }
        if (settings.app_logo) {
          localStorage.setItem('website-brand-logo', resolveBrandAssetUrl(settings.app_logo));
        }
      } catch (_) {}
    }
  }
}

/**
 * Helper to get cached settings immediately on page load to prevent delays
 */
function getCachedSettings(): GlobalSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const cachedName = localStorage.getItem('website-brand-name');
    const cachedLoginBrand = localStorage.getItem('website-login-brand');
    const cachedLogo = localStorage.getItem('website-brand-logo');
    const cachedFav = localStorage.getItem('website-brand-favicon');
    // If the cache contains legacy dummy 'Multani POS', clear it so real backend data shows
    if (cachedName && (cachedName.includes('Multani') || cachedName.includes('multani'))) {
      localStorage.removeItem('website-brand-name');
      localStorage.removeItem('website-login-brand');
      localStorage.removeItem('website-brand-logo');
      localStorage.removeItem('website-brand-favicon');
      return DEFAULT_SETTINGS;
    }
    if (cachedLoginBrand || cachedName || cachedLogo || cachedFav) {
      return {
        ...DEFAULT_SETTINGS,
        app_name: cachedName || '',
        restaurant_name: cachedName || '',
        login_brand_name: cachedLoginBrand || cachedName || '',
        app_logo: resolveBrandAssetUrl(cachedLogo) || DEFAULT_SETTINGS.app_logo,
        app_favicon: resolveBrandAssetUrl(cachedFav) || DEFAULT_SETTINGS.app_favicon,
      };
    }
  } catch (_) {}
  return DEFAULT_SETTINGS;
}

/**
 * STEP 1: Custom hook useBranding to fetch settings via SWR and update metadata
 */
export function useBranding() {
  const { data: rawSettings, error, isLoading, mutate } = useSWR<GlobalSettings>(
    SETTINGS_API,
    fetcher,
    {
      revalidateOnFocus: true,
      refreshInterval: 15000, // Live poll every 15 seconds to prevent server saturation
      fallbackData: DEFAULT_SETTINGS,
    }
  );

  const initialCached = typeof window !== 'undefined' ? getCachedSettings() : DEFAULT_SETTINGS;
  const rawLogo = rawSettings?.app_logo || rawSettings?.logo_url;
  const rawFav = rawSettings?.app_favicon || rawSettings?.favicon_url || rawLogo;

  const settings: GlobalSettings = {
    ...DEFAULT_SETTINGS,
    ...initialCached,
    ...(rawSettings || {}),
    app_name: (rawSettings?.app_name as string) || (rawSettings?.restaurant_name as string) || initialCached.app_name || '',
    login_brand_name: (rawSettings?.login_brand_name as string) || (rawSettings?.app_name as string) || initialCached.login_brand_name || '',
    app_logo: resolveBrandAssetUrl(rawLogo) || initialCached.app_logo || DEFAULT_SETTINGS.app_logo,
    app_favicon: resolveBrandAssetUrl(rawFav) || initialCached.app_favicon || DEFAULT_SETTINGS.app_favicon,
  };

  // STEP 2: Update browser tab and favicon immediately and whenever settings change
  useEffect(() => {
    updateBrowserMetadata(settings);
  }, [settings.app_name, settings.login_brand_name, settings.app_favicon, settings.app_logo]);

  return {
    settings,
    loading: isLoading,
    error,
    refresh: mutate,
  };
}

export default useBranding;
