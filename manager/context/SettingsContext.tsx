'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { BrandSettings } from '@/lib/types';
import { DEFAULT_BRAND_SETTINGS } from '@/lib/mockData';
import { resolveBrandAssetUrl, updateBrowserFavicon, updateBrowserTitle } from '@/lib/brandSync';

interface SettingsContextType {
  settings: BrandSettings;
  isLoading: boolean;
  isBackendConnected: boolean;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType>({
  settings: DEFAULT_BRAND_SETTINGS,
  isLoading: true,
  isBackendConnected: false,
  refreshSettings: async () => {},
});

export function SettingsProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings?: BrandSettings;
}) {
  const [settings, setSettings] = useState<BrandSettings>(
    initialSettings || DEFAULT_BRAND_SETTINGS
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBackendConnected, setIsBackendConnected] = useState<boolean>(false);

  const applyDocumentBranding = useCallback((brand: BrandSettings) => {
    if (typeof document === 'undefined') return;

    // 1. Dynamically update browser tab title to match admin-configured Manager Terminal Brand Name
    const managerTabTitle = brand.manager_brand_name || 'Manager';
    updateBrowserTitle(managerTabTitle);

    // 2. Dynamically update browser favicon to admin-configured brand favicon/logo
    const rawFavicon =
      brand.app_favicon ||
      brand.favicon_url ||
      brand.favicon ||
      brand.manager_logo ||
      brand.logo_url ||
      brand.app_logo;

    const resolvedFavicon = resolveBrandAssetUrl(rawFavicon) || '/favicon.ico';
    updateBrowserFavicon(resolvedFavicon);
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const response = await fetch('/api/settings', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      if (response.ok) {
        const data = await response.json();
        const rawLogo =
          data.manager_logo ||
          data.logo_url ||
          data.app_logo ||
          data.logo ||
          data.restaurantLogo ||
          DEFAULT_BRAND_SETTINGS.logo_url;
        const activeLogo = resolveBrandAssetUrl(rawLogo) || '/favicon.ico';

        const rawFavicon =
          data.app_favicon ||
          data.favicon_url ||
          data.favicon ||
          rawLogo ||
          DEFAULT_BRAND_SETTINGS.favicon_url;
        const activeFavicon = resolveBrandAssetUrl(rawFavicon) || '/favicon.ico';

        const activeBrandName =
          data.restaurant_name ||
          data.app_name ||
          data.restaurantName ||
          data.name ||
          'Restaurant';

        const merged: BrandSettings = {
          ...DEFAULT_BRAND_SETTINGS,
          ...data,
          restaurant_name: activeBrandName,
          app_name: activeBrandName,
          pos_brand_name: data.pos_brand_name || 'POS',
          kitchen_brand_name: data.kitchen_brand_name || data.kds_brand_name || 'Kitchen',
          manager_brand_name: data.manager_brand_name || 'Manager',
          manager_logo: activeLogo,
          logo_url: activeLogo,
          favicon_url: activeFavicon,
          app_favicon: activeFavicon,
        };

        setSettings(merged);
        setIsBackendConnected(Boolean(data.isBackendConnected));
        applyDocumentBranding(merged);
        return;
      }
    } catch (err) {
      console.error('[SettingsContext] Failed to fetch settings:', err);
    }
  }, [applyDocumentBranding]);

  // Initial load and periodic polling every 4 seconds + on tab focus + cross-tab events
  useEffect(() => {
    fetchSettings().finally(() => setIsLoading(false));

    const handleFocus = () => {
      fetchSettings();
    };
    window.addEventListener('focus', handleFocus);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchSettings();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Also listen to cross-window storage/branding events from Admin, POS, and Kitchen
    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === 'website-branding' ||
        e.key === 'brand-update' ||
        e.key === 'brand_settings' ||
        e.key === 'settings' ||
        e.key === 'pos_restaurant_settings' ||
        e.key === 'website-brand-favicon' ||
        e.key === 'website-brand-name' ||
        e.key === 'website-brand-logo'
      ) {
        fetchSettings();
      }
    };
    window.addEventListener('storage', handleStorage);

    // Custom event dispatched from Admin/POS portal if running in same window
    const handleBrandingEvent = () => {
      fetchSettings();
    };
    window.addEventListener('website-branding-change', handleBrandingEvent);
    window.addEventListener('restaurant-settings-updated', handleBrandingEvent);

    // BroadcastChannel if supported
    let broadcastChannel: BroadcastChannel | null = null;
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        broadcastChannel = new BroadcastChannel('website-branding-channel');
        broadcastChannel.onmessage = () => {
          fetchSettings();
        };
      }
    } catch {
      // ignore
    }

    const interval = setInterval(() => {
      fetchSettings();
    }, 4000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('website-branding-change', handleBrandingEvent);
      if (broadcastChannel) {
        broadcastChannel.close();
      }
      clearInterval(interval);
    };
  }, [fetchSettings]);

  return (
    <SettingsContext.Provider value={{ settings, isLoading, isBackendConnected, refreshSettings: fetchSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
