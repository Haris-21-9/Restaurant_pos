import { NextResponse } from 'next/server';
import fs from 'fs';
import os from 'os';
import path from 'path';

const BACKEND_BASE = (() => {
  const envBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
  if (envBackend && (!process.env.VERCEL || (!envBackend.includes('127.0.0.1') && !envBackend.includes('localhost')))) {
    return envBackend.replace(/\/+$/, '');
  }
  return process.env.VERCEL
    ? 'https://restaurant-backend-iota.vercel.app'
    : 'http://127.0.0.1:8000';
})();

function sanitizeAssetUrl(val: unknown, fallbackPath: string): string {
  if (typeof val !== 'string' || !val.trim()) {
    return `${BACKEND_BASE}${fallbackPath}`;
  }
  const trimmed = val.trim();
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return trimmed;
  const localMatch = trimmed.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i);
  if (localMatch) {
    return `${BACKEND_BASE}${localMatch[3] || fallbackPath}`;
  }
  if (trimmed.startsWith('/')) {
    return `${BACKEND_BASE}${trimmed}`;
  }
  if (BACKEND_BASE.startsWith('https://') && trimmed.startsWith('http://')) {
    return `https://${trimmed.slice(7)}`;
  }
  return trimmed;
}

function normalizeSettings(raw: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...raw };
  delete copy.app_logo_data;
  delete copy.app_favicon_data;
  const logo = sanitizeAssetUrl(copy.app_logo || copy.logo_url || copy.logo, '/branding/logo.jfif');
  const favicon = sanitizeAssetUrl(copy.app_favicon || copy.favicon_url || copy.favicon || logo, '/branding/favicon.jfif');
  return {
    ...copy,
    app_logo: logo,
    logo_url: logo,
    logo,
    restaurantLogo: logo,
    app_favicon: favicon,
    favicon_url: favicon,
    favicon,
  };
}

// Real branding defaults extracted from active database
const INITIAL_SETTINGS = {
  app_name: 'Restaurant',
  restaurant_name: 'Restaurant',
  pos_brand_name: 'POS',
  kitchen_brand_name: 'KDS',
  kds_brand_name: 'KDS',
  login_brand_name: 'Login',
  app_logo: `${BACKEND_BASE}/branding/logo.jfif`,
  app_favicon: `${BACKEND_BASE}/branding/favicon.jfif`,
  currency: 'Rs.',
  tax_rate: '5.0',
};

const CACHE_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), '.settings_cache.json')
  : path.join(process.cwd(), '.settings_cache.json');

function loadPersistentCache() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const content = fs.readFileSync(CACHE_FILE, 'utf-8');
      const data = JSON.parse(content);
      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        return normalizeSettings({ ...INITIAL_SETTINGS, ...data });
      }
    }
  } catch {}
  return INITIAL_SETTINGS;
}

function savePersistentCache(data: Record<string, unknown>) {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch {}
}

let memoryCache: Record<string, unknown> = loadPersistentCache();
let lastFetchTime = 0;
let isRevalidating = false;
const CACHE_STALE_MS = 10000; // 10 seconds: serve instantly from cache and revalidate in background

async function revalidateBackend() {
  if (isRevalidating) return;
  isRevalidating = true;

  const backendUrl =
    process.env.BACKEND_SETTINGS_API || `${BACKEND_BASE}/api/settings`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(backendUrl, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        Connection: 'close',
      },
      cache: 'no-store',
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const freshData = await res.json();
      if (freshData && typeof freshData === 'object' && Object.keys(freshData).length > 0) {
        memoryCache = normalizeSettings({ ...INITIAL_SETTINGS, ...freshData });
        lastFetchTime = Date.now();
        savePersistentCache(memoryCache);
      }
    }
  } catch {
    // Backend momentarily busy or timed out; gracefully keep serving persistent cache without console noise
  } finally {
    isRevalidating = false;
  }
}

export async function GET() {
  const now = Date.now();

  // If cache is older than 10 seconds, trigger async background revalidation without blocking
  if (now - lastFetchTime > CACHE_STALE_MS) {
    // Fire-and-forget background revalidation
    revalidateBackend();
  }

  // Return cached settings instantly (< 1ms response time)
  return NextResponse.json(normalizeSettings(memoryCache || INITIAL_SETTINGS), {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Cache-Control': 'public, max-age=5, stale-while-revalidate=60',
      'X-Cache': memoryCache ? 'HIT' : 'FALLBACK',
    },
  });
}
