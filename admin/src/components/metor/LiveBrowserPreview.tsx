import React, { useState } from "react";
import { LayoutTemplate, Monitor, Flame, LogIn, ShieldCheck, Bike, Radio } from "lucide-react";

export interface LiveBrowserPreviewProps {
  posBrandName: string;
  kitchenBrandName: string;
  loginBrandName?: string;
  managerBrandName?: string;
  deliveryBrandName?: string;
  logoPreview?: string;
  faviconPreview?: string;
  appName?: string;
}

export function LiveBrowserPreview({
  posBrandName,
  kitchenBrandName,
  loginBrandName = "Login",
  managerBrandName = "Manager",
  deliveryBrandName = "Delivery Terminal",
  logoPreview,
  faviconPreview,
  appName = "POS",
}: LiveBrowserPreviewProps) {
  const [filter, setFilter] = useState<
    "all" | "pos" | "kitchen" | "login" | "manager" | "delivery" | "combined"
  >("all");
  const [combinedActiveTab, setCombinedActiveTab] = useState<
    "pos" | "kitchen" | "login" | "manager" | "delivery"
  >("pos");

  const resolvedPosTitle =
    posBrandName.trim() || (appName.trim() ? `${appName.trim()} POS` : "POS");
  const resolvedKitchenTitle =
    kitchenBrandName.trim() || (appName.trim() ? `${appName.trim()} Kitchen` : "Kitchen");
  const resolvedLoginTitle =
    loginBrandName.trim() || (appName.trim() ? `${appName.trim()} Login` : "Login");
  const resolvedManagerTitle =
    managerBrandName.trim() || (appName.trim() ? `${appName.trim()} Manager` : "Manager");
  const resolvedDeliveryTitle =
    deliveryBrandName.trim() ||
    (appName.trim() ? `${appName.trim()} Delivery` : "Delivery");

  const activeFavicon = faviconPreview || logoPreview;

  return (
    <div className="global-settings-card">
      {/* Header */}
      <div className="card-header-bar flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <LayoutTemplate className="w-4 h-4 text-blue-500" />
          Live Browser Tab Preview
        </h2>
        {/* Segmented Control / Tab Menu */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium flex-wrap gap-0.5">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              filter === "all"
                ? "bg-white dark:bg-slate-900 text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter("pos")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              filter === "pos"
                ? "bg-white dark:bg-slate-900 text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            POS
          </button>
          <button
            type="button"
            onClick={() => setFilter("kitchen")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              filter === "kitchen"
                ? "bg-white dark:bg-slate-900 text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Kitchen
          </button>
          <button
            type="button"
            onClick={() => setFilter("login")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              filter === "login"
                ? "bg-white dark:bg-slate-900 text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setFilter("manager")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              filter === "manager"
                ? "bg-white dark:bg-slate-900 text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Manager
          </button>
          <button
            type="button"
            onClick={() => setFilter("delivery")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              filter === "delivery"
                ? "bg-white dark:bg-slate-900 text-foreground font-semibold shadow-xs text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Delivery
          </button>
          <button
            type="button"
            onClick={() => setFilter("combined")}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
              filter === "combined"
                ? "bg-white dark:bg-slate-900 text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Combined
          </button>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* POS Cashier Terminal Mockup Card */}
        {(filter === "all" || filter === "pos") && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-blue-500" />
                POS Cashier Terminal
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                POS Tab
              </span>
            </div>
            <div className="mock-browser-window">
              <div className="mock-browser-topbar">
                <div className="mock-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                </div>
                <div className="mock-tab active">
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-blue-500 inline-block" />
                  )}
                  <span className="truncate max-w-[200px] font-medium text-xs">
                    {resolvedPosTitle}
                  </span>
                </div>
              </div>
              <div className="mock-browser-content">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active POS browser logo and title preview
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Kitchen Terminal (KDS) Mockup Card */}
        {(filter === "all" || filter === "kitchen") && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Kitchen Terminal (KDS)
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                Kitchen Tab
              </span>
            </div>
            <div className="mock-browser-window">
              <div className="mock-browser-topbar">
                <div className="mock-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                </div>
                <div className="mock-tab active">
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-amber-500 inline-block" />
                  )}
                  <span className="truncate max-w-[200px] font-medium text-xs">
                    {resolvedKitchenTitle}
                  </span>
                </div>
              </div>
              <div className="mock-browser-content">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Kitchen browser logo and title preview
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Login Gateway Terminal Mockup Card */}
        {(filter === "all" || filter === "login") && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <LogIn className="w-3.5 h-3.5 text-indigo-500" />
                Staff Login Gateway
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                Login Tab
              </span>
            </div>
            <div className="mock-browser-window">
              <div className="mock-browser-topbar">
                <div className="mock-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                </div>
                <div className="mock-tab active">
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-indigo-500 inline-block" />
                  )}
                  <span className="truncate max-w-[200px] font-medium text-xs">
                    {resolvedLoginTitle}
                  </span>
                </div>
              </div>
              <div className="mock-browser-content">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Login browser logo and title preview
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Manager Operations Portal Mockup Card */}
        {(filter === "all" || filter === "manager") && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                Manager Operations Portal
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                Manager Tab
              </span>
            </div>
            <div className="mock-browser-window">
              <div className="mock-browser-topbar">
                <div className="mock-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                </div>
                <div className="mock-tab active">
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Manager Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-sky-500 inline-block" />
                  )}
                  <span className="truncate max-w-[200px] font-medium text-xs">
                    {resolvedManagerTitle}
                  </span>
                </div>
              </div>
              <div className="mock-browser-content">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Manager browser logo and title preview
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delivery Fleet Terminal Mockup Card */}
        {(filter === "all" || filter === "delivery") && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Bike className="w-3.5 h-3.5 text-emerald-500" />
                Delivery Fleet Terminal (All Rider Terminals)
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Delivery Tab
              </span>
            </div>
            <div className="mock-browser-window">
              <div className="mock-browser-topbar">
                <div className="mock-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                </div>
                <div className="mock-tab active border-emerald-500/30">
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Delivery Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-emerald-500 inline-block" />
                  )}
                  <span className="truncate max-w-[220px] font-medium text-xs">
                    {resolvedDeliveryTitle}
                  </span>
                </div>
              </div>
              <div className="mock-browser-content">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-xs text-muted-foreground flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>
                      Active Rider Terminal preview: Unified brand & logo across every separate rider terminal
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <Radio className="w-3 h-3 animate-ping" />
                    Realtime Rider Telemetry
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Combined Multi-Tab Browser View */}
        {filter === "combined" && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <LayoutTemplate className="w-3.5 h-3.5 text-blue-500" />
                Multi-Tab Browser View
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20">
                Click tabs to switch
              </span>
            </div>
            <div className="mock-browser-window">
              <div className="mock-browser-topbar flex-wrap gap-y-2">
                <div className="mock-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-yellow" />
                  <span className="dot dot-green" />
                </div>
                {/* POS Tab */}
                <div
                  onClick={() => setCombinedActiveTab("pos")}
                  className={`mock-tab cursor-pointer ${
                    combinedActiveTab === "pos" ? "active" : "inactive"
                  }`}
                >
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-blue-500 inline-block" />
                  )}
                  <span className="truncate max-w-[100px] font-medium text-xs">
                    {resolvedPosTitle}
                  </span>
                </div>
                {/* Kitchen Tab */}
                <div
                  onClick={() => setCombinedActiveTab("kitchen")}
                  className={`mock-tab cursor-pointer ${
                    combinedActiveTab === "kitchen" ? "active" : "inactive"
                  }`}
                >
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-amber-500 inline-block" />
                  )}
                  <span className="truncate max-w-[100px] font-medium text-xs">
                    {resolvedKitchenTitle}
                  </span>
                </div>
                {/* Login Tab */}
                <div
                  onClick={() => setCombinedActiveTab("login")}
                  className={`mock-tab cursor-pointer ${
                    combinedActiveTab === "login" ? "active" : "inactive"
                  }`}
                >
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-indigo-500 inline-block" />
                  )}
                  <span className="truncate max-w-[100px] font-medium text-xs">
                    {resolvedLoginTitle}
                  </span>
                </div>
                {/* Manager Tab */}
                <div
                  onClick={() => setCombinedActiveTab("manager")}
                  className={`mock-tab cursor-pointer ${
                    combinedActiveTab === "manager" ? "active" : "inactive"
                  }`}
                >
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Manager Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-sky-500 inline-block" />
                  )}
                  <span className="truncate max-w-[100px] font-medium text-xs">
                    {resolvedManagerTitle}
                  </span>
                </div>
                {/* Delivery Tab */}
                <div
                  onClick={() => setCombinedActiveTab("delivery")}
                  className={`mock-tab cursor-pointer ${
                    combinedActiveTab === "delivery" ? "active" : "inactive"
                  }`}
                >
                  {activeFavicon ? (
                    <img
                      src={activeFavicon}
                      alt="Delivery Favicon"
                      className="w-3.5 h-3.5 object-contain rounded"
                    />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded bg-emerald-500 inline-block" />
                  )}
                  <span className="truncate max-w-[110px] font-medium text-xs">
                    {resolvedDeliveryTitle}
                  </span>
                </div>
              </div>
              <div className="mock-browser-content">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active{" "}
                  {combinedActiveTab === "pos"
                    ? "POS"
                    : combinedActiveTab === "kitchen"
                    ? "Kitchen"
                    : combinedActiveTab === "login"
                    ? "Login"
                    : combinedActiveTab === "manager"
                    ? "Manager"
                    : "Delivery"}
                  {" "}browser logo and title preview (Synchronized for all terminals)
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default LiveBrowserPreview;
