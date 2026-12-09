"use client";

import React, { useEffect } from "react";
import useSWR from "swr";
import { updateBrowserFavicon, broadcastBrandSettings, resolveBrandAssetUrl } from "@/utils/brandSync";

export interface GlobalSettings {
  app_name?: string;
  app_logo?: string;
  app_favicon?: string;
  tax_rate?: string | number;
  currency?: string;
  restaurant_name?: string;
  pos_brand_name?: string;
  kds_brand_name?: string;
  logo_url?: string;
  logo?: string;
  favicon_url?: string;
  favicon?: string;
  [key: string]: any;
}

const SETTINGS_API =
  process.env.NEXT_PUBLIC_SETTINGS_API || "/api/settings";

const fetcher = async (url: string): Promise<GlobalSettings> => {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`Failed to fetch settings from ${url}`);
  }
  return res.json();
};

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  // Revalidate on focus and poll every 3 seconds to catch live updates from Admin Settings
  const { data: settings } = useSWR<GlobalSettings>(SETTINGS_API, fetcher, {
    revalidateOnFocus: true,
    refreshInterval: 3000,
  });

  useEffect(() => {
    if (!settings) return;

    const brandTitle = settings.restaurant_name || settings.app_name || "Restaurant";

    const rawBrandLogo =
      settings.app_logo ||
      settings.logo_url ||
      settings.logo ||
      settings.restaurantLogo;

    const brandLogo = resolveBrandAssetUrl(rawBrandLogo);

    const rawFavicon =
      settings.app_favicon ||
      settings.favicon_url ||
      settings.favicon ||
      rawBrandLogo;

    const faviconUrl = resolveBrandAssetUrl(rawFavicon);

    // 1. Dynamically update document title using specific pos_brand_name
    const posTitle = settings.pos_brand_name || brandTitle || "Multani POS";
    document.title = settings.pos_brand_name || posTitle;
    if (brandTitle) {

      try {
        localStorage.setItem("website-brand-name", brandTitle);
        if (brandLogo) {
          localStorage.setItem("website-brand-logo", brandLogo);
        }

        const posSettings = {
          restaurant_name: brandTitle,
          restaurantName: brandTitle,
          restaurantLogo: brandLogo,
          app_logo: brandLogo,
          pos_brand_name: settings.pos_brand_name || brandTitle,
          kds_brand_name: settings.kds_brand_name || `${settings.app_name || "Restaurant"} Kitchen`,
          logo_url: brandLogo,
          logo: brandLogo,
          favicon_url: faviconUrl,
          currency: settings.currency || "Rs. ",
        };
        localStorage.setItem("pos_restaurant_settings", JSON.stringify(posSettings));
        window.dispatchEvent(
          new CustomEvent("restaurant-settings-updated", { detail: posSettings })
        );

        broadcastBrandSettings({
          restaurantName: brandTitle,
          restaurantLogo: brandLogo,
          faviconUrl: faviconUrl,
          currency: settings.currency || "Rs. ",
        });
      } catch {}
    }

    // 2. Dynamically replace browser favicon with active brand logo
    if (faviconUrl) {
      updateBrowserFavicon(faviconUrl);
      try {
        localStorage.setItem("website-brand-favicon", faviconUrl);
      } catch {}
    }
  }, [settings]);

  return <>{children}</>;
}

export default BrandingProvider;
