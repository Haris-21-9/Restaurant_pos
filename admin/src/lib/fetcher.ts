// SWR Reusable Fetcher Utility with Laravel Sanctum Bearer Token Support and Supabase Fallback
import { supabase } from "./supabase";
import { API_BASE, isBackendOnline, markBackendOffline, markBackendOnline } from "./circuitBreaker";
import { normalizeSettingsAssets } from "./brandAsset";

export { API_BASE };

/**
 * Reusable fetcher for SWR that automatically attaches
 * the Laravel Sanctum Bearer token from localStorage,
 * with live Supabase PostgreSQL fallback for offline resilience.
 */
export async function fetcher<T = any>(endpointOrUrl: string): Promise<T> {
  // During SSR in Node.js, do not block the server on external backend HTTP requests.
  if (typeof window === "undefined") {
    if (endpointOrUrl.includes("settings")) {
      return { app_name: "Restaurant", currency: "Rs." } as unknown as T;
    }
    return [] as unknown as T;
  }

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("auth_token") ||
        localStorage.getItem("token") ||
        localStorage.getItem("multani_token")
      : null;

  let cleanEndpoint = endpointOrUrl;
  if (!cleanEndpoint.startsWith("http://") && !cleanEndpoint.startsWith("https://")) {
    if (cleanEndpoint.startsWith("/api/")) {
      cleanEndpoint = cleanEndpoint.substring(4);
    } else if (cleanEndpoint === "/api") {
      cleanEndpoint = "";
    }
  }

  const url =
    endpointOrUrl.startsWith("http://") || endpointOrUrl.startsWith("https://")
      ? endpointOrUrl
      : `${API_BASE}${cleanEndpoint.startsWith("/") ? "" : "/"}${cleanEndpoint}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const executeSupabaseFallback = async (): Promise<T | null> => {
    try {
      const ep = cleanEndpoint.startsWith("/") ? cleanEndpoint : `/${cleanEndpoint}`;
      if (ep === "/products" || ep.startsWith("/products")) {
        const { data, error } = await supabase
          .from("products")
          .select("*, category:categories(*), cuisine_style:cuisine_styles(*), inventory:inventories(*)")
          .order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/recipes" || ep.startsWith("/recipes")) {
        const { data, error } = await supabase
          .from("recipes")
          .select("*, product:products(*), raw_ingredient:inventories(*, product:products(*))")
          .order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/inventory" || ep.startsWith("/inventory")) {
        const { data, error } = await supabase
          .from("inventories")
          .select("*, product:products(*)")
          .order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/categories" || ep.startsWith("/categories")) {
        const { data, error } = await supabase.from("categories").select("*").order("name");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/promotions" || ep.startsWith("/promotions")) {
        const { data, error } = await supabase
          .from("promotions")
          .select("*, promotion_products(*, product:products(*))")
          .order("created_at", { ascending: false });
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/employees" || ep.startsWith("/employees")) {
        const { data, error } = await supabase.from("employees").select("*").order("id");
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/orders" || ep.startsWith("/orders")) {
        const { data, error } = await supabase
          .from("orders")
          .select("*, order_items(*)")
          .order("id", { ascending: false })
          .limit(500);
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/shifts" || ep.startsWith("/shifts")) {
        const { data, error } = await supabase
          .from("shift_logs")
          .select("*")
          .order("id", { ascending: false })
          .limit(300);
        if (!error && Array.isArray(data)) return data as unknown as T;
      } else if (ep === "/settings" || ep === "/api/settings" || ep.endsWith("/settings")) {
        const { data, error } = await supabase.from("settings").select("*");
        if (!error && Array.isArray(data) && data.length > 0) {
          const mapped = data.reduce((acc: any, row: any) => {
            if (row.key) acc[row.key] = row.value;
            return acc;
          }, {});
          return normalizeSettingsAssets(mapped) as unknown as T;
        }
        return {
          app_name: "Restaurant",
          restaurant_name: "Restaurant",
          currency: "Rs.",
        } as unknown as T;
      } else if (ep.includes("/notifications")) {
        const { data, error } = await supabase
          .from("notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20);
        if (!error && Array.isArray(data)) {
          const alerts = data.map((n: any) => ({
            id: String(n.id),
            title: n.title || "Operations Alert",
            message: n.message || "",
            product_name: n.station || n.origin_terminal || "Terminal",
            urgency: n.is_urgent ? "critical" : "warning",
            created_at: n.created_at || new Date().toISOString(),
          }));
          return {
            unread_count: alerts.length,
            alerts,
          } as unknown as T;
        }
        return { unread_count: 0, alerts: [] } as unknown as T;
      }
    } catch {
      // Fallback below
    }
    return null;
  };

  // Fast path: if backend is offline, bypass network call completely to eliminate ERR_CONNECTION_REFUSED
  const online = await isBackendOnline();
  if (!online) {
    const fb = await executeSupabaseFallback();
    if (fb !== null) return fb;
    return (cleanEndpoint.includes("settings") ? {} : []) as unknown as T;
  }

  let response: Response;
  try {
    response = await fetch(url, { headers });
    markBackendOnline();
  } catch {
    markBackendOffline();
    const fb = await executeSupabaseFallback();
    if (fb !== null) return fb;
    return (cleanEndpoint.includes("settings") ? {} : []) as unknown as T;
  }

  if (!response.ok) {
    const fb = await executeSupabaseFallback();
    if (fb !== null) return fb;

    let errorMsg = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errJson = await response.json();
      if (errJson.message) errorMsg = errJson.message;
      else if (errJson.errors) {
        errorMsg = Object.values(errJson.errors).flat().join(", ");
      }
    } catch {
      // ignore json parse error
    }
    const error = new Error(errorMsg);
    (error as any).status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json();
  if (cleanEndpoint === "/settings" || cleanEndpoint.endsWith("/settings")) {
    return normalizeSettingsAssets(data) as T;
  }
  return data;
}

export default fetcher;
