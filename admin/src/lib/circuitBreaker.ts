// Centralized backend availability and circuit-breaker coordinator
const isVercelHost =
  typeof window !== "undefined"
    ? window.location.hostname.endsWith(".vercel.app")
    : Boolean((typeof process !== "undefined" && process.env?.["VERCEL"]) || false);

const envApiBase = (import.meta as any).env?.VITE_API_BASE_URL;
export const API_BASE =
  envApiBase && (!isVercelHost || (!envApiBase.includes("127.0.0.1") && !envApiBase.includes("localhost")))
    ? envApiBase
    : isVercelHost
      ? "https://restaurant-backend-iota.vercel.app/api"
      : "http://127.0.0.1:8000/api";

const OFFLINE_COOLDOWN_KEY = "multani_backend_offline_until";
const COOLDOWN_DURATION_MS = 60000; // 60 seconds

let inMemoryBackendOnline: boolean | null = null;
let inflightProbe: Promise<boolean> | null = null;

export function isSSR(): boolean {
  return typeof window === "undefined";
}

export function isOfflineCooldownActive(): boolean {
  if (isSSR()) return true;
  try {
    const raw = sessionStorage.getItem(OFFLINE_COOLDOWN_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (Date.now() < until) {
      return true;
    }
    sessionStorage.removeItem(OFFLINE_COOLDOWN_KEY);
  } catch {
    // sessionStorage not available
  }
  return false;
}

export function markBackendOffline(): void {
  inMemoryBackendOnline = false;
  if (!isSSR()) {
    try {
      sessionStorage.setItem(OFFLINE_COOLDOWN_KEY, String(Date.now() + COOLDOWN_DURATION_MS));
    } catch {}
  }
}

export function markBackendOnline(): void {
  inMemoryBackendOnline = true;
  if (!isSSR()) {
    try {
      sessionStorage.removeItem(OFFLINE_COOLDOWN_KEY);
    } catch {}
  }
}

/**
 * Checks whether the backend API is reachable.
 * Coalesces concurrent calls into a single quick probe (1.2s timeout)
 * and respects the session offline cooldown so we do not spam connection refused errors.
 */
export async function isBackendOnline(): Promise<boolean> {
  if (isSSR()) return false;

  // 1. If session cooldown says it is offline, skip network completely
  if (isOfflineCooldownActive()) {
    inMemoryBackendOnline = false;
    return false;
  }

  // 2. If memory state is confirmed online, return true
  if (inMemoryBackendOnline === true) {
    return true;
  }

  // 3. If a probe is already running, wait for it instead of launching multiple concurrent requests
  if (inflightProbe) {
    return inflightProbe;
  }

  // 4. Launch a single controlled probe
  inflightProbe = (async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);

      // Probe /settings endpoint
      const response = await fetch(`${API_BASE}/settings`, {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timeoutId);

      // Any HTTP response from the server (even 401/403/200) means the server is online
      if (response.status > 0) {
        markBackendOnline();
        return true;
      }
    } catch {
      // Server unreachable or connection refused
    }

    markBackendOffline();
    return false;
  })().finally(() => {
    inflightProbe = null;
  });

  return inflightProbe;
}
