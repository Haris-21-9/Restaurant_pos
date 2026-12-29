import { API_BASE } from "./circuitBreaker";

/**
 * Returns the active backend origin (without trailing `/api`).
 */
export function getBackendOrigin(): string {
  return API_BASE.replace(/\/api\/?$/, "");
}

/**
 * Sanitizes branding/media URLs so legacy `localhost:8000` / `127.0.0.1:8000`
 * values, relative `/storage` or `/api/branding` paths, and `http://` URLs on
 * HTTPS pages never trigger Mixed Content or ERR_CONNECTION_REFUSED errors.
 */
export function resolveBrandAssetUrl(url?: unknown, fallback = ""): string {
  if (typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return trimmed;
  }

  const backendOrigin = getBackendOrigin();
  const isHttpsPage =
    typeof window !== "undefined" && window.location.protocol === "https:";
  const isVercelProd = backendOrigin.startsWith("https://");

  const mapLegacyBrandingPath = (path: string): string => {
    if (isVercelProd && path.startsWith("/storage/branding/")) {
      const lower = path.toLowerCase();
      return lower.includes("favicon")
        ? `${backendOrigin}/api/branding/favicon`
        : `${backendOrigin}/api/branding/logo`;
    }
    return `${backendOrigin}${path}`;
  };

  const localMatch = trimmed.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i);
  if (localMatch) {
    const path = localMatch[3] || "";
    if (!path) return fallback;
    return mapLegacyBrandingPath(path);
  }

  if (trimmed.startsWith("/storage/") || trimmed.startsWith("/api/branding/") || trimmed.startsWith("/branding/")) {
    return mapLegacyBrandingPath(trimmed);
  }

  if (trimmed.startsWith("/")) {
    return trimmed;
  }

  if (isVercelProd && trimmed.includes("/storage/branding/")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.pathname.startsWith("/storage/branding/")) {
        return mapLegacyBrandingPath(parsed.pathname);
      }
    } catch {
      // ignore invalid URL
    }
  }

  if (isHttpsPage && trimmed.startsWith("http://")) {
    return `https://${trimmed.slice(7)}`;
  }

  return trimmed;
}

const ASSET_KEYS = [
  "app_logo",
  "app_favicon",
  "manager_logo",
  "logo_url",
  "logo",
  "restaurantLogo",
  "favicon_url",
  "favicon",
] as const;

/**
 * Normalizes all branding image keys in a settings payload returned by the API or Supabase fallback.
 */
export function normalizeSettingsAssets<T extends Record<string, any>>(settings: T): T {
  if (!settings || typeof settings !== "object") return settings;
  const copy: Record<string, any> = { ...settings };
  delete copy.app_logo_data;
  delete copy.app_favicon_data;

  for (const key of ASSET_KEYS) {
    if (typeof copy[key] === "string" && copy[key].trim() !== "") {
      copy[key] = resolveBrandAssetUrl(copy[key]);
    }
  }

  return copy as T;
}
