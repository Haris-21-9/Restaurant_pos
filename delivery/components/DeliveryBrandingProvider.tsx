"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface DeliveryBrandingContextValue {
  deliveryBrandName: string;
  brandLogo: string;
  brandFavicon: string;
  appName: string;
}

const defaultBranding: DeliveryBrandingContextValue = {
  deliveryBrandName: "Delivery",
  brandLogo: "",
  brandFavicon: "",
  appName: "Restaurant POS",
};

const DeliveryBrandingContext = createContext<DeliveryBrandingContextValue>(defaultBranding);

export function useDeliveryBranding() {
  return useContext(DeliveryBrandingContext);
}

const envApiBase = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.VITE_API_BASE_URL;
const isVercelHost =
  typeof window !== "undefined"
    ? window.location.hostname.endsWith(".vercel.app")
    : Boolean(process.env.VERCEL);
const API_BASE =
  envApiBase && (!isVercelHost || !envApiBase.includes("127.0.0.1"))
    ? envApiBase
    : isVercelHost
      ? "https://restaurant-backend-iota.vercel.app/api"
      : "http://127.0.0.1:8000/api";

export function DeliveryBrandingProvider({ children }: { children: React.ReactNode }) {
  const [branding, setBranding] = useState<DeliveryBrandingContextValue>(defaultBranding);

  useEffect(() => {
    let isMounted = true;

    // 1. Hydration-safe initial cache restore on client mount
    try {
      const cached = localStorage.getItem("multani_delivery_branding");
      if (cached) {
        const parsed = JSON.parse(cached);
        setBranding({ ...defaultBranding, ...parsed });
      } else {
        const savedName = localStorage.getItem("delivery-brand-name");
        if (savedName) {
          setBranding((prev) => ({ ...prev, deliveryBrandName: savedName }));
        }
      }
    } catch { }

    const fetchBranding = async () => {
      try {
        const res = await fetch(`${API_BASE}/settings`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!isMounted) return;

        const resolvedDeliveryBrandName =
          data.delivery_brand_name ||
          (data.app_name ? `${data.app_name} Delivery` : "Delivery");

        const resolvedLogo =
          data.app_logo ||
          data.logo_url ||
          data.logo ||
          data.restaurantLogo ||
          "";

        const resolvedFavicon =
          data.app_favicon ||
          data.favicon_url ||
          data.favicon ||
          resolvedLogo ||
          "";

        const newBranding: DeliveryBrandingContextValue = {
          deliveryBrandName: resolvedDeliveryBrandName,
          brandLogo: resolvedLogo,
          brandFavicon: resolvedFavicon,
          appName: data.app_name || "Restaurant POS",
        };

        setBranding(newBranding);

        try {
          localStorage.setItem("multani_delivery_branding", JSON.stringify(newBranding));
          localStorage.setItem("delivery-brand-name", resolvedDeliveryBrandName);
        } catch { }

        // 1. Dynamic document title (shows exclusively what admin configured)
        document.title = resolvedDeliveryBrandName;

        // 2. Dynamic browser favicon
        if (resolvedFavicon) {
          const existing = document.querySelectorAll<HTMLLinkElement>(
            "link[rel*='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']"
          );
          if (existing.length > 0) {
            existing.forEach((el) => {
              el.href = resolvedFavicon;
            });
          } else {
            const link = document.createElement("link");
            link.rel = "icon";
            link.href = resolvedFavicon;
            document.head.appendChild(link);
          }
        }
      } catch { }
    };

    fetchBranding();
    const interval = setInterval(fetchBranding, 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <DeliveryBrandingContext.Provider value={branding}>
      {children}
    </DeliveryBrandingContext.Provider>
  );
}

export default DeliveryBrandingProvider;

