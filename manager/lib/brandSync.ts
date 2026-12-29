/**
 * Centralized brand synchronization utility for Restaurant Name, Logo, and Browser Favicon
 * Dynamically propagates changes across Admin, POS, Kitchen, and Manager in real-time
 */

function getManagerBackendOrigin(): string {
  const envBackend = process.env.NEXT_PUBLIC_BACKEND_URL;
  const isVercel =
    typeof window !== 'undefined'
      ? window.location.hostname.endsWith('.vercel.app')
      : Boolean(process.env.VERCEL);
  const base =
    envBackend && (!isVercel || (!envBackend.includes('127.0.0.1') && !envBackend.includes('localhost')))
      ? envBackend
      : isVercel
        ? 'https://restaurant-backend-iota.vercel.app'
        : 'http://127.0.0.1:8000';
  return base.replace(/\/$/, '');
}

export function resolveBrandAssetUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  const backendBase = getManagerBackendOrigin();
  const localMatch = trimmed.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i);
  if (localMatch) {
    return `${backendBase}${localMatch[3] || ''}`;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && trimmed.startsWith('http://')) {
      return `https://${trimmed.slice(7)}`;
    }
    return trimmed;
  }
  const clean = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (clean.startsWith('/storage/') || clean.startsWith('/api/branding/') || clean.startsWith('/branding/')) {
    return `${backendBase}${clean}`;
  }
  return clean;
}

/**
 * Dynamically changes the browser tab favicon icon to the active brand logo/favicon set by admin
 */
export function updateBrowserFavicon(iconUrl: string) {
  if (typeof window === 'undefined' || !iconUrl) return;
  try {
    const isInlineOrBlob = iconUrl.startsWith('data:') || iconUrl.startsWith('blob:');
    const cleanUrl = isInlineOrBlob || iconUrl.includes('?') ? iconUrl : `${iconUrl}?v=${Date.now()}`;
    const lower = iconUrl.toLowerCase();
    let mimeType = 'image/png';
    if (lower.includes('.svg')) mimeType = 'image/svg+xml';
    else if (lower.includes('.ico')) mimeType = 'image/x-icon';
    else if (lower.includes('.jfif') || lower.includes('.jpg') || lower.includes('.jpeg')) mimeType = 'image/jpeg';
    else if (lower.includes('.webp')) mimeType = 'image/webp';

    const existing = document.querySelectorAll<HTMLLinkElement>(
      "link[rel*='icon'], link[rel='apple-touch-icon'], link[rel='shortcut icon']"
    );

    if (existing.length > 0) {
      existing.forEach((el) => {
        el.href = cleanUrl;
        if (el.type) el.type = mimeType;
      });
    } else {
      const iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.type = mimeType;
      iconLink.href = cleanUrl;
      document.head.appendChild(iconLink);
    }
  } catch (err) {
    console.error('[brandSync] Failed to update browser favicon:', err);
  }
}

/**
 * Dynamically updates the browser document title to match Admin Brand Setting (e.g. "Manager")
 */
export function updateBrowserTitle(managerBrandTitle?: string) {
  if (typeof document === 'undefined') return;
  document.title = managerBrandTitle || 'Manager';
}
