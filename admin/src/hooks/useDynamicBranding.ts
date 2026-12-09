import useSWR from "swr";
import { useEffect } from "react";
import { fetcher } from "@/lib/fetcher";

export interface DynamicSettings {
  app_name?: string;
  app_logo?: string;
  app_favicon?: string;
  tax_rate?: string | number;
  currency?: string;
  restaurant_name?: string;
  [key: string]: any;
}

/**
 * Dynamic Branding Injector Hook (React / Vite Admin)
 * Fetches /api/settings via SWR and dynamically updates document.title
 * and the <link rel="icon"> favicon href in the DOM.
 */
export function useDynamicBranding() {
  const {
    data: settings,
    error,
    mutate,
    isLoading,
  } = useSWR<DynamicSettings>("/api/settings", fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 60000,
  });

  useEffect(() => {
    if (!settings) return;

    // 1. Maintain "Admin dashboard" title on dashboard instead of overriding with store app_name
    if (typeof window !== "undefined") {
      const isDashboard = window.location.pathname === "/" || window.location.pathname === "";
      if (isDashboard) {
        document.title = "Admin dashboard";
      }
    }

    if (settings.app_name) {
      // Persist and broadcast branding changes for immediate shell brand sync
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("website-brand-name", settings.app_name);
          if (settings.app_logo) {
            localStorage.setItem("website-brand-logo", settings.app_logo);
          }
          window.dispatchEvent(
            new CustomEvent("website-branding-change", {
              detail: {
                brandName: settings.app_name,
                logoUrl: settings.app_logo,
              },
            }),
          );
        } catch {
          // ignore localStorage error
        }
      }
    }

    // 2. Dynamically update <link rel="icon">
    if (settings.app_favicon) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = settings.app_favicon;
    }
  }, [settings]);

  return { settings, error, mutate, isLoading };
}

export default useDynamicBranding;
