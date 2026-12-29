import React, { useState, useEffect, useRef } from "react";
import useSWR, { mutate } from "swr";
import {
  Upload,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  SlidersHorizontal,
  DollarSign,
  Percent,
  Layers,
  Utensils,
  Flame,
  Monitor,
  LogIn,
  ShieldCheck,
  Bike,
} from "lucide-react";
import { toast } from "sonner";
import { fetcher, API_BASE } from "@/lib/fetcher";
import { resolveBrandAssetUrl } from "@/lib/brandAsset";
import { Button } from "@/components/ui/button";
import { LiveBrowserPreview } from "./LiveBrowserPreview";
import "./GlobalSettingsPage.css";

interface SettingsData {
  app_name?: string;
  pos_brand_name?: string;
  kitchen_brand_name?: string;
  kds_brand_name?: string;
  login_brand_name?: string;
  manager_brand_name?: string;
  delivery_brand_name?: string;
  app_logo?: string;
  app_favicon?: string;
  tax_rate?: string | number;
  currency?: string;
  restaurant_name?: string;
  [key: string]: any;
}

const API_ENDPOINT = `${API_BASE}/settings`;

export function GlobalSettingsPage() {
  const { data: settings } = useSWR<SettingsData>("/api/settings", fetcher, {
    revalidateOnFocus: true,
    dedupingInterval: 3000,
  });

  // Brand and Terminal Names State
  const [appName, setAppName] = useState("Multani POS");
  const [posBrandName, setPosBrandName] = useState("Multani POS");
  const [kitchenBrandName, setKitchenBrandName] = useState("Multani Kitchen");
  const [loginBrandName, setLoginBrandName] = useState("Multani POS Login");
  const [managerBrandName, setManagerBrandName] = useState("Multani Manager");
  const [deliveryBrandName, setDeliveryBrandName] = useState("Multani Delivery");

  // Financial Defaults
  const [currency, setCurrency] = useState("Rs. ");
  const [taxRate, setTaxRate] = useState("5.0");

  // Unified File upload and preview states (same across ALL terminals and browser tabs)
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [faviconPreview, setFaviconPreview] = useState<string>("");

  const [isSaving, setIsSaving] = useState(false);

  const logoInputRef = useRef<HTMLInputElement>(null);

  // Sync state when data is loaded from API
  useEffect(() => {
    if (settings) {
      if (settings.app_name) setAppName(settings.app_name);
      if (settings.pos_brand_name) {
        setPosBrandName(settings.pos_brand_name);
      } else if (settings.app_name) {
        setPosBrandName(`${settings.app_name} POS`);
      }
      const kBrand = settings.kitchen_brand_name || settings.kds_brand_name;
      if (kBrand) {
        setKitchenBrandName(kBrand);
      } else if (settings.app_name) {
        setKitchenBrandName(`${settings.app_name} Kitchen`);
      }
      if (settings.login_brand_name) {
        setLoginBrandName(settings.login_brand_name);
      } else if (settings.app_name) {
        setLoginBrandName(`${settings.app_name} Login`);
      }
      if (settings.manager_brand_name) {
        setManagerBrandName(settings.manager_brand_name);
      } else if (settings.app_name) {
        setManagerBrandName(`${settings.app_name} Manager`);
      }
      if (settings.delivery_brand_name) {
        setDeliveryBrandName(settings.delivery_brand_name);
      } else if (settings.app_name) {
        setDeliveryBrandName(`${settings.app_name} Delivery`);
      }
      if (settings.app_logo && !logoFile) {
        const safeLogo = resolveBrandAssetUrl(settings.app_logo);
        const safeFavicon = resolveBrandAssetUrl(settings.app_favicon || safeLogo);
        setLogoPreview(safeLogo);
        setFaviconPreview(safeFavicon);
      }
      if (settings.currency) setCurrency(settings.currency);
      if (settings.tax_rate !== undefined) setTaxRate(String(settings.tax_rate));
    }
  }, [settings, logoFile]);

  // Clean up object URLs on unmount or file change
  useEffect(() => {
    return () => {
      if (logoPreview && logoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreview);
      }
      if (faviconPreview && faviconPreview.startsWith("blob:")) {
        URL.revokeObjectURL(faviconPreview);
      }
    };
  }, [logoPreview, faviconPreview]);

  // When a brand logo is uploaded, it automatically sets as the logo and browser favicon for ALL terminals
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please upload an image file (PNG, JPG, SVG, WebP, or ICO)");
        return;
      }
      setLogoFile(file);
      const url = URL.createObjectURL(file);
      setLogoPreview(url);
      setFaviconPreview(url);

      // Instant live browser favicon update
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = url;

      toast.info("Logo selected! Applied to all terminals and browser tab icons.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName.trim()) {
      toast.error("Main Brand Name cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append("app_name", appName.trim());
      formData.append("pos_brand_name", posBrandName.trim() || "Multani POS");
      formData.append("kitchen_brand_name", kitchenBrandName.trim() || "Multani Kitchen");
      formData.append("kds_brand_name", kitchenBrandName.trim() || "Multani Kitchen");
      formData.append("login_brand_name", loginBrandName.trim() || `${appName.trim()} Login`);
      formData.append("manager_brand_name", managerBrandName.trim() || `${appName.trim()} Manager`);
      formData.append("delivery_brand_name", deliveryBrandName.trim() || `${appName.trim()} Delivery`);
      formData.append("currency", currency);
      formData.append("tax_rate", taxRate);

      // Single unified logo for ALL terminals (POS, Kitchen, Login, Manager, Admin) and browser tabs
      if (logoFile) {
        formData.append("app_logo", logoFile);
        formData.append("app_favicon", logoFile);
      }

      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || localStorage.getItem("multani_token")
          : null;

      const response = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      if (!response.ok) {
        let errMessage = "Failed to update brand settings";
        try {
          const errJson = await response.json();
          if (errJson.message) errMessage = errJson.message;
        } catch {}
        throw new Error(errMessage);
      }

      const result = await response.json();

      // Trigger SWR mutation across the app
      await mutate("/api/settings");

      // Clear local file buffers since they are now persisted
      setLogoFile(null);
      const activeLogo = resolveBrandAssetUrl(result.settings?.app_logo || result.app_logo) || logoPreview;
      const activeFavicon = resolveBrandAssetUrl(result.settings?.app_favicon || result.app_favicon || activeLogo) || activeLogo;
      if (activeLogo) setLogoPreview(activeLogo);
      if (activeFavicon) setFaviconPreview(activeFavicon);

      // Instant local DOM title update
      document.title = appName.trim();

      // Instant local DOM browser favicon update
      if (activeFavicon) {
        let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
        if (!link) {
          link = document.createElement("link");
          link.rel = "icon";
          document.head.appendChild(link);
        }
        link.href = activeFavicon;
      }

      // Save delivery brand name locally as well
      try {
        localStorage.setItem("delivery-brand-name", deliveryBrandName.trim());
      } catch {}

      // Broadcast event for live MetorShell sync
      window.dispatchEvent(
        new CustomEvent("website-branding-change", {
          detail: {
            brandName: appName.trim(),
            logoUrl: activeLogo,
            managerBrandName: managerBrandName.trim(),
            deliveryBrandName: deliveryBrandName.trim(),
          },
        }),
      );

      toast.success("Brand settings saved successfully!", {
        description:
          "Updated unified brand logo and terminal brand names across all platforms and browsers.",
      });
    } catch (err: any) {
      toast.error(err.message || "An error occurred while saving brand settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetForm = () => {
    if (settings) {
      setAppName(settings.app_name || "Multani POS");
      setPosBrandName(settings.pos_brand_name || "Multani POS");
      setKitchenBrandName(settings.kitchen_brand_name || settings.kds_brand_name || "Multani Kitchen");
      setLoginBrandName(settings.login_brand_name || `${settings.app_name || "Multani POS"} Login`);
      setManagerBrandName(settings.manager_brand_name || `${settings.app_name || "Multani POS"} Manager`);
      setDeliveryBrandName(settings.delivery_brand_name || `${settings.app_name || "Multani POS"} Delivery`);
      setLogoFile(null);
      setLogoPreview(resolveBrandAssetUrl(settings.app_logo) || "");
      setFaviconPreview(resolveBrandAssetUrl(settings.app_favicon || settings.app_logo) || "");
      setCurrency(settings.currency || "Rs. ");
      setTaxRate(String(settings.tax_rate ?? "5.0"));
      toast.info("Form reverted to current database values.");
    }
  };

  return (
    <div className="global-settings-container">
      {/* Page Header */}
      <div className="global-settings-header">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <SlidersHorizontal className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Brand setting</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage unified brand identity, logo, browser favicon, and terminal brand names across
              all platforms.
            </p>
          </div>
        </div>
      </div>

      <div className="global-settings-grid">
        {/* Left Column: Brand Configuration Form */}
        <div className="global-settings-card">
          <div className="card-header-bar">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-500" />
              Brand & Terminal Identity
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Main Application Brand Name */}
            <div className="form-group">
              <label htmlFor="app-name-input" className="form-label">
                Main Brand Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="app-name-input"
                type="text"
                className="form-input"
                placeholder="e.g., Multani POS"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                required
              />
              <p className="form-help-text">
                Primary name displayed in browser document titles, Admin Dashboard, and terminals.
              </p>
            </div>

            {/* TERMINAL BRAND NAMES Section */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-border space-y-4">
              <div className="flex items-center gap-2 pb-1 border-b border-border/60">
                <Monitor className="w-4 h-4 text-blue-500" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  TERMINAL BRAND NAMES
                </h3>
              </div>

              {/* POS Terminal Brand Name */}
              <div className="form-group">
                <label htmlFor="pos-brand-input" className="form-label flex items-center gap-2">
                  <Utensils className="w-3.5 h-3.5 text-blue-500" />
                  POS Terminal Brand Name
                </label>
                <input
                  id="pos-brand-input"
                  type="text"
                  className="form-input"
                  placeholder="Multani POS"
                  value={posBrandName}
                  onChange={(e) => setPosBrandName(e.target.value)}
                />
                <p className="form-help-text">
                  Displayed on cashier screen header and printed customer thermal receipts.
                </p>
              </div>

              {/* KDS Kitchen Terminal Brand Name */}
              <div className="form-group">
                <label htmlFor="kds-brand-input" className="form-label flex items-center gap-2">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  KDS Kitchen Terminal Brand Name
                </label>
                <input
                  id="kds-brand-input"
                  type="text"
                  className="form-input"
                  placeholder="Multani Kitchen"
                  value={kitchenBrandName}
                  onChange={(e) => setKitchenBrandName(e.target.value)}
                />
                <p className="form-help-text">
                  Displayed on the Kitchen Display System (KDS) screen for kitchen staff.
                </p>
              </div>

              {/* Login Page Brand Name */}
              <div className="form-group">
                <label htmlFor="login-brand-input" className="form-label flex items-center gap-2">
                  <LogIn className="w-3.5 h-3.5 text-indigo-500" />
                  Login Page Brand Name
                </label>
                <input
                  id="login-brand-input"
                  type="text"
                  className="form-input"
                  placeholder="Multani POS Login"
                  value={loginBrandName}
                  onChange={(e) => setLoginBrandName(e.target.value)}
                />
                <p className="form-help-text">
                  Displayed on the login card header, staff authentication form, and browser tab.
                </p>
              </div>

              {/* Manager Terminal Brand Name */}
              <div className="form-group">
                <label htmlFor="manager-brand-input" className="form-label flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                  Manager Terminal Brand Name
                </label>
                <input
                  id="manager-brand-input"
                  type="text"
                  className="form-input"
                  placeholder="Multani Manager"
                  value={managerBrandName}
                  onChange={(e) => setManagerBrandName(e.target.value)}
                />
                <p className="form-help-text">
                  Displayed on the Manager Portal operations command center, header, and browser tab.
                </p>
              </div>

              {/* Delivery Fleet Terminal Brand Name */}
              <div className="form-group">
                <label htmlFor="delivery-brand-input" className="form-label flex items-center gap-2">
                  <Bike className="w-3.5 h-3.5 text-emerald-500" />
                  Delivery Terminal Brand Name
                </label>
                <input
                  id="delivery-brand-input"
                  type="text"
                  className="form-input"
                  placeholder="Multani Delivery"
                  value={deliveryBrandName}
                  onChange={(e) => setDeliveryBrandName(e.target.value)}
                />
                <p className="form-help-text">
                  Displayed on Rider Delivery Terminals across all riders, rider header, and mobile browser tabs.
                </p>
              </div>
            </div>

            {/* Main Brand Logo & Browser Favicon (Unified) */}
            <div className="form-group">
              <label className="form-label">Brand Logo (Also Applied as Browser Tab Logo)</label>
              <div className="upload-box-wrapper">
                <div
                  className="upload-dropzone"
                  onClick={() => logoInputRef.current?.click()}
                  title="Click to select Brand Logo"
                >
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon"
                    className="hidden"
                    onChange={handleLogoChange}
                  />
                  <div className="flex flex-col items-center justify-center p-4 text-center">
                    <Upload className="w-6 h-6 text-muted-foreground mb-2" />
                    <span className="text-sm font-medium text-foreground">
                      Click to upload brand logo
                    </span>
                    <span className="text-xs text-muted-foreground mt-0.5">
                      PNG, JPG, SVG, WebP, or ICO (max 4MB)
                    </span>
                  </div>
                </div>

                {logoPreview && (
                  <div className="logo-preview-card">
                    <img
                      src={logoPreview}
                      alt="Logo Preview"
                      className="logo-img-preview"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = "none";
                      }}
                    />
                    <div>
                      <div className="text-xs font-semibold text-foreground">
                        {logoFile ? `Selected: ${logoFile.name}` : "Active Brand Logo"}
                      </div>
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Synced to browser icon
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-2 p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-700 dark:text-blue-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  When you upload your Brand Logo, it automatically sets the browser tab logo
                  (favicon) and navbar logos across all frontends!
                </span>
              </div>
            </div>

            {/* Currency & Tax Defaults */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border/50">
              <div className="form-group">
                <label className="form-label flex items-center gap-1.5">
                  <DollarSign className="w-3.5 h-3.5 text-blue-500" />
                  Currency Symbol
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Rs. "
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-blue-500" />
                  Sales Tax Rate (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  className="form-input"
                  placeholder="5.0"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={handleResetForm} disabled={isSaving}>
                Reset
              </Button>
              <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white gap-2 font-medium"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving Changes...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Save & Apply Brand Settings
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>

        {/* Right Column: Live Mockup Previews */}
        <div className="space-y-6">
          {/* Live Browser Tab Preview Component */}
          <LiveBrowserPreview
            posBrandName={posBrandName}
            kitchenBrandName={kitchenBrandName}
            loginBrandName={loginBrandName}
            managerBrandName={managerBrandName}
            deliveryBrandName={deliveryBrandName}
            logoPreview={logoPreview}
            faviconPreview={faviconPreview}
            appName={appName}
          />

          {/* Connected Terminals & Frontends */}
          <div className="global-settings-card">
            <div className="card-header-bar">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-500" />
                Connected Terminals & Frontends
              </h2>
            </div>
            <div className="p-6 space-y-3">
              {/* Admin Dashboard */}
              <div className="frontend-item">
                <div className="flex items-center gap-2.5">
                  <span className="status-indicator online" />
                  <div>
                    <strong className="text-sm font-semibold text-foreground">
                      Admin Dashboard
                    </strong>
                    <span className="text-xs text-blue-600 dark:text-blue-400 block font-medium">
                      {appName || "Multani POS"}
                    </span>
                  </div>
                </div>
                <span className="badge-active">Active</span>
              </div>

              {/* POS Terminal */}
              <div className="frontend-item">
                <div className="flex items-center gap-2.5">
                  <span className="status-indicator online" />
                  <div>
                    <strong className="text-sm font-semibold text-foreground">
                      POS Cashier Terminal
                    </strong>
                    <span className="text-xs text-blue-600 dark:text-blue-400 block font-medium">
                      {posBrandName || `${appName || "Multani"} POS`}
                    </span>
                  </div>
                </div>
                <span className="badge-active">Synced</span>
              </div>

              {/* KDS Kitchen Terminal */}
              <div className="frontend-item">
                <div className="flex items-center gap-2.5">
                  <span className="status-indicator online" />
                  <div>
                    <strong className="text-sm font-semibold text-foreground">
                      KDS Kitchen Terminal
                    </strong>
                    <span className="text-xs text-amber-600 dark:text-amber-400 block font-medium">
                      {kitchenBrandName || `${appName || "Multani"} Kitchen`}
                    </span>
                  </div>
                </div>
                <span className="badge-active">Synced</span>
              </div>

              {/* Staff Login Portal */}
              <div className="frontend-item">
                <div className="flex items-center gap-2.5">
                  <span className="status-indicator online" />
                  <div>
                    <strong className="text-sm font-semibold text-foreground">
                      Staff Login Portal
                    </strong>
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 block font-medium">
                      {loginBrandName || `${appName || "Multani"} | Staff Login`}
                    </span>
                  </div>
                </div>
                <span className="badge-active">Synced</span>
              </div>

              {/* Manager Operations Portal */}
              <div className="frontend-item">
                <div className="flex items-center gap-2.5">
                  <span className="status-indicator online" />
                  <div>
                    <strong className="text-sm font-semibold text-foreground">
                      Manager Operations Portal
                    </strong>
                    <span className="text-xs text-sky-600 dark:text-sky-400 block font-medium">
                      {managerBrandName || `${appName || "Multani"} Manager`}
                    </span>
                  </div>
                </div>
                <span className="badge-active">Synced</span>
              </div>

              {/* Delivery Fleet Terminal */}
              <div className="frontend-item">
                <div className="flex items-center gap-2.5">
                  <span className="status-indicator online" />
                  <div>
                    <strong className="text-sm font-semibold text-foreground">
                      Rider Delivery Terminal (All Fleet Riders)
                    </strong>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 block font-medium">
                      {deliveryBrandName || `${appName || "Multani"} Delivery`}
                    </span>
                  </div>
                </div>
                <span className="badge-active">Synced</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GlobalSettingsPage;
