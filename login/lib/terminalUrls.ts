const PRODUCTION_URLS = {
  backend: 'https://restaurant-backend-iota.vercel.app',
  login: 'https://restaurant-login.vercel.app',
  admin: 'https://restaurant-admin-fawn.vercel.app',
  delivery: 'https://restaurant-delivery-teal.vercel.app',
  kitchen: 'https://restaurant-kitchen-seven.vercel.app',
  manager: 'https://restaurant-manager-azure-beta.vercel.app',
  pos: 'https://restaurant-pos-cashier.vercel.app',
} as const;

const PLACEHOLDER_DOMAINS = new Set([
  'https://restaurant-admin.vercel.app',
  'https://restaurant-delivery.vercel.app',
  'https://restaurant-kitchen.vercel.app',
  'https://restaurant-manager.vercel.app',
  'https://restaurant-pos.vercel.app',
]);

export function isVercelRuntime(): boolean {
  if (typeof window !== 'undefined') {
    return window.location.hostname.endsWith('.vercel.app');
  }
  return Boolean(process.env.VERCEL);
}

function cleanUrl(url?: string | null): string {
  const trimmed = (url || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1')) {
    return `http://${trimmed}`;
  }
  return `https://${trimmed}`;
}

export function resolveTerminalUrl(
  envValue: string | undefined,
  key: keyof typeof PRODUCTION_URLS,
  localFallback: string
): string {
  const cleaned = cleanUrl(envValue);
  if (isVercelRuntime()) {
    if (
      !cleaned ||
      cleaned.includes('localhost') ||
      cleaned.includes('127.0.0.1') ||
      PLACEHOLDER_DOMAINS.has(cleaned)
    ) {
      return PRODUCTION_URLS[key];
    }
    return cleaned;
  }
  return cleaned || localFallback;
}
