"use client";

import React, { useEffect } from "react";

const envApiBase = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.VITE_API_BASE_URL;
const isVercelHost =
  typeof window !== "undefined"
    ? window.location.hostname.endsWith(".vercel.app")
    : Boolean(process.env.VERCEL);
const API_BASE =
  envApiBase && (!isVercelHost || (!envApiBase.includes("127.0.0.1") && !envApiBase.includes("localhost")))
    ? envApiBase
    : isVercelHost
      ? "https://restaurant-backend-iota.vercel.app/api"
      : "http://127.0.0.1:8000/api";

const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, "");

export function resolveKitchenAssetUrl(url?: unknown): string {
  if (typeof url !== "string" || !url.trim()) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;
  const localMatch = trimmed.match(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i);
  if (localMatch) {
    return `${BACKEND_ORIGIN}${localMatch[3] || ""}`;
  }
  if (trimmed.startsWith("/storage/") || trimmed.startsWith("/api/branding/") || trimmed.startsWith("/branding/")) {
    return `${BACKEND_ORIGIN}${trimmed}`;
  }
  if (typeof window !== "undefined" && window.location.protocol === "https:" && trimmed.startsWith("http://")) {
    return `https://${trimmed.slice(7)}`;
  }
  return trimmed;
}

export function KitchenBrandingProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let isMounted = true;

    const fetchBranding = async () => {
      try {
        const res = await fetch(`${API_BASE}/settings`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) return;
        const settings = await res.json();
        if (!isMounted) return;

        // 1. Dynamically update document title using specific kitchen_brand_name
        const kitchenTitle =
          settings.kitchen_brand_name ||
          settings.kds_brand_name ||
          (settings.app_name ? `${settings.app_name} Kitchen` : "Multani Kitchen");
        document.title = settings.kitchen_brand_name || kitchenTitle;

        // 2. Dynamically pull global app_favicon for browser tab icon
        const fav = resolveKitchenAssetUrl(
          settings.app_favicon ||
            settings.favicon_url ||
            settings.favicon ||
            settings.app_logo,
        );
        if (fav) {
          try {
            localStorage.setItem("kds_brand_favicon", fav);
          } catch {}

          const existing = document.querySelectorAll<HTMLLinkElement>(
            "link[rel*='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']"
          );
          if (existing.length > 0) {
            existing.forEach((el) => {
              el.href = fav;
            });
          } else {
            const link = document.createElement("link");
            link.rel = "icon";
            link.href = fav;
            document.head.appendChild(link);
          }
        }
      } catch {}
    };

    fetchBranding();
    const interval = setInterval(fetchBranding, 3000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return <>{children}</>;
}

export default KitchenBrandingProvider;
