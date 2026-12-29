// Centralized brand synchronization utility for Restaurant Name, Logo, and Browser Favicon
// Dynamically propagates changes to POS, Kitchen, Login, and Browser tab in real-time

export interface BrandSettings {
  restaurantName: string;
  restaurantLogo?: string;
  faviconUrl?: string;
  tagline?: string;
  currency?: string;
}

export interface BrandPreset {
  id: string;
  name: string;
  logo: string;
  tagline: string;
  badge: string;
}

export const BRAND_PRESETS: BrandPreset[] = [
  {
    id: 'sanpos',
    name: 'SanPOS Gourmet',
    logo: '/favicon.ico',
    tagline: 'Modern POS & Culinary Management',
    badge: 'Flagship',
  },
  {
    id: 'kalasan',
    name: 'The Kalasan',
    logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=128&auto=format&fit=crop&q=80',
    tagline: 'Authentic Heritage Grill & Kitchen',
    badge: 'Indonesian',
  },
  {
    id: 'royal_biryani',
    name: 'Royal Biryani & Grill',
    logo: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=128&auto=format&fit=crop&q=80',
    tagline: 'Finest Dum Biryani, Kebabs & Tandoor',
    badge: 'Desi / Indian',
  },
  {
    id: 'artisan_pizza',
    name: 'Artisan Pizza Co.',
    logo: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=128&auto=format&fit=crop&q=80',
    tagline: 'Wood-Fired Neapolitan Pizza & Pasta',
    badge: 'Italian',
  },
  {
    id: 'tokyo_ramen',
    name: 'Tokyo Ramen Bar',
    logo: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=128&auto=format&fit=crop&q=80',
    tagline: 'Handcrafted Noodles & Rich Tonkotsu Broth',
    badge: 'Japanese',
  },
];

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  restaurantName: 'Restaurant POS',
  restaurantLogo: '/favicon.ico',
  faviconUrl: '/favicon.ico',
  tagline: 'Modern Point of Sale & Kitchen Management',
  currency: 'Rs. ',
};

export function resolveBrandAssetUrl(url?: string | null): string {
  if (!url) return '';
  let sanitized = url.trim();
  if (sanitized.startsWith('data:') || sanitized.startsWith('blob:')) return sanitized;
  // Strip dead localhost/127.0.0.1 port 8000 prefixes if stored in local storage so Next.js rewrites handle them
  const localMatch = sanitized.match(/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/.*)?$/i);
  if (localMatch) {
    sanitized = localMatch[3] || '';
  }
  if (typeof window !== 'undefined' && window.location.protocol === 'https:' && sanitized.startsWith('http://')) {
    return `https://${sanitized.slice(7)}`;
  }
  if (sanitized.startsWith('http://') || sanitized.startsWith('https://')) {
    return sanitized;
  }
  if (!sanitized) return '';
  const clean = sanitized.startsWith('/') ? sanitized : `/${sanitized}`;
  return clean;
}

export function getStoredBrandSettings(): BrandSettings {
  if (typeof window === 'undefined') return DEFAULT_BRAND_SETTINGS;
  try {
    const raw = localStorage.getItem('pos_restaurant_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      const rawLogo =
        parsed.app_logo ||
        parsed.logo_url ||
        parsed.logo ||
        parsed.restaurantLogo ||
        DEFAULT_BRAND_SETTINGS.restaurantLogo;
      const rawFavicon =
        parsed.app_favicon ||
        parsed.favicon_url ||
        parsed.favicon ||
        rawLogo ||
        DEFAULT_BRAND_SETTINGS.faviconUrl;

      return {
        ...DEFAULT_BRAND_SETTINGS,
        ...parsed,
        restaurantName:
          parsed.restaurant_name ||
          parsed.restaurantName ||
          parsed.pos_brand_name ||
          DEFAULT_BRAND_SETTINGS.restaurantName,
        restaurantLogo: resolveBrandAssetUrl(rawLogo),
        faviconUrl: resolveBrandAssetUrl(rawFavicon),
      };
    }
  } catch {}
  return DEFAULT_BRAND_SETTINGS;
}

/**
 * Dynamically changes the browser tab favicon icon to the active brand logo across all terminals
 */
export function updateBrowserFavicon(iconUrl: string) {
  if (typeof window === 'undefined' || !iconUrl) return;
  try {
    // Safely update existing icon links without removing them to prevent React reconciliation crashes
    const isInlineOrBlob = iconUrl.startsWith('data:') || iconUrl.startsWith('blob:');
    const cleanUrl = isInlineOrBlob || iconUrl.includes('?') ? iconUrl : `${iconUrl}?v=${Date.now()}`;
    const lower = iconUrl.toLowerCase();
    let mimeType = 'image/png';
    if (lower.includes('.svg')) mimeType = 'image/svg+xml';
    else if (lower.includes('.ico')) mimeType = 'image/x-icon';
    else if (lower.includes('.jfif') || lower.includes('.jpg') || lower.includes('.jpeg')) mimeType = 'image/jpeg';
    else if (lower.includes('.webp')) mimeType = 'image/webp';

    const existing = document.querySelectorAll(
      "link[rel*='icon'], link[rel='apple-touch-icon'], link[rel='shortcut icon']"
    );

    if (existing.length > 0) {
      existing.forEach((el) => {
        const link = el as HTMLLinkElement;
        link.href = cleanUrl;
        if (link.type) link.type = mimeType;
      });
    } else {
      const iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.type = mimeType;
      iconLink.href = cleanUrl;
      document.head.appendChild(iconLink);
    }
  } catch (err) {
    console.error('Failed to update browser favicon:', err);
  }
}

/**
 * Dynamically updates the browser document title
 */
export function updateBrowserTitle(portalName: string, restaurantName?: string) {
  if (typeof window === 'undefined') return;
  const name = restaurantName || getStoredBrandSettings().restaurantName || 'Restaurant';
  document.title = name || 'Restaurant';
}

/**
 * Persist brand settings locally and notify all listening portals
 */
export function broadcastBrandSettings(settings: Partial<BrandSettings>) {
  if (typeof window === 'undefined') return;
  try {
    const current = getStoredBrandSettings();
    const updated: BrandSettings = {
      ...current,
      ...settings,
      restaurantName: settings.restaurantName || current.restaurantName,
      restaurantLogo: settings.restaurantLogo || current.restaurantLogo,
      faviconUrl: settings.faviconUrl || settings.restaurantLogo || current.faviconUrl,
    };

    localStorage.setItem(
      'pos_restaurant_settings',
      JSON.stringify({
        restaurant_name: updated.restaurantName,
        restaurantName: updated.restaurantName,
        logo_url: updated.restaurantLogo,
        logo: updated.restaurantLogo,
        favicon_url: updated.faviconUrl,
        tagline: updated.tagline,
        currency: updated.currency,
      })
    );

    // Update browser tab elements immediately
    if (updated.faviconUrl) {
      updateBrowserFavicon(updated.faviconUrl);
    }

    // Dispatch custom event for real-time in-app listeners
    window.dispatchEvent(
      new CustomEvent('restaurant-settings-updated', { detail: updated })
    );
  } catch (err) {
    console.error('Failed to broadcast brand settings:', err);
  }
}

/**
 * Subscribe to brand settings changes (same tab via custom event, cross-tab via storage event)
 */
export function subscribeToBrandSettings(callback: (settings: BrandSettings) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleCustomEvent = (e: Event) => {
    const detail = (e as CustomEvent<BrandSettings>).detail;
    if (detail) {
      callback(detail);
      if (detail.faviconUrl) updateBrowserFavicon(detail.faviconUrl);
    }
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === 'pos_restaurant_settings' || e.key === 'website-brand-logo' || e.key === null) {
      const updated = getStoredBrandSettings();
      callback(updated);
      if (updated.faviconUrl) {
        updateBrowserFavicon(updated.faviconUrl);
      }
    }
  };

  window.addEventListener('restaurant-settings-updated', handleCustomEvent);
  window.addEventListener('storage', handleStorage);

  return () => {
    window.removeEventListener('restaurant-settings-updated', handleCustomEvent);
    window.removeEventListener('storage', handleStorage);
  };
}
