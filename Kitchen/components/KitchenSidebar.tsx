'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChefHat,
  CheckCircle2,
  UtensilsCrossed,
  Layers,
  TrendingUp,
  Settings,
  Volume2,
  VolumeX,
  Sun,
  Moon,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import { resolveKitchenAssetUrl } from '@/components/KitchenBrandingProvider';

export type KitchenViewType =
  | 'kds'
  | 'finished'
  | 'prep-summary'
  | 'stations'
  | 'analytics'
  | 'settings';

interface KitchenSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeView: KitchenViewType;
  onSelectView: (view: KitchenViewType) => void;
  activeCount: number;
  servedCount: number;
  prepItemsCount: number;
  isDark: boolean;
  toggleTheme: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  onRefresh: () => void;
  isLoading?: boolean;
  brandName?: string;
  brandLogo?: string;
  parentAppName?: string;
  onLogout?: () => void;
}

export default function KitchenSidebar({
  isOpen,
  onClose,
  activeView,
  onSelectView,
  activeCount,
  servedCount,
  prepItemsCount,
  isDark,
  toggleTheme,
  soundEnabled,
  toggleSound,
  onLogout,
  onRefresh,
  isLoading = false,
  brandName,
  brandLogo,
  parentAppName,
}: KitchenSidebarProps) {
  const [liveBrandName, setLiveBrandName] = useState<string>(brandName || 'Kitchen Display');
  const [liveBrandLogo, setLiveBrandLogo] = useState<string>(brandLogo || '');
  const [liveParentName, setLiveParentName] = useState<string>(parentAppName || 'Restaurant POS');
  const [isSidebarMounted, setIsSidebarMounted] = useState<boolean>(false);

  useEffect(() => {
    setIsSidebarMounted(true);
    try {
      const savedLogo = resolveKitchenAssetUrl(localStorage.getItem('kds_brand_logo'));
      if (savedLogo) setLiveBrandLogo((prev) => prev || savedLogo);
      const savedName = localStorage.getItem('kds_brand_name');
      if (savedName) setLiveBrandName((prev) => prev || savedName);
      const savedParent = localStorage.getItem('kds_parent_app_name');
      if (savedParent) setLiveParentName((prev) => prev || savedParent);
    } catch {}
  }, []);

  useEffect(() => {
    if (brandName) setLiveBrandName(brandName);
    if (brandLogo) setLiveBrandLogo(brandLogo);
    if (parentAppName) setLiveParentName(parentAppName);
  }, [brandName, brandLogo, parentAppName]);

  // Live fallback fetch directly to admin backend settings API
  useEffect(() => {
    const fetchApiSettings = async () => {
      try {
        const envApiBase =
          process.env.NEXT_PUBLIC_API_BASE_URL ||
          process.env.VITE_API_BASE_URL;
        const isVercel = window.location.hostname.endsWith('.vercel.app');
        const apiBase =
          envApiBase && (!isVercel || (!envApiBase.includes('127.0.0.1') && !envApiBase.includes('localhost')))
            ? envApiBase
            : isVercel
              ? 'https://restaurant-backend-iota.vercel.app/api'
              : 'http://127.0.0.1:8000/api';
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(`${apiBase}/settings`, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        clearTimeout(timeoutId);
        if (!res.ok) return;
        const s = await res.json();
        const resolvedName =
          s.kitchen_brand_name ||
          s.kds_brand_name ||
          (s.restaurant_name ? `${s.restaurant_name} Kitchen` : '') ||
          (s.app_name ? `${s.app_name} Kitchen` : '') ||
          'Kitchen Display';
        const resolvedParent = s.restaurant_name || s.app_name || 'Restaurant POS';
        const resolvedLogo = resolveKitchenAssetUrl(s.app_logo || s.logo_url || s.logo || s.restaurantLogo || '');

        setLiveBrandName((prev: string) => brandName || prev || resolvedName);
        setLiveParentName((prev: string) => parentAppName || prev || resolvedParent);
        if (resolvedLogo) setLiveBrandLogo((prev: string) => brandLogo || prev || resolvedLogo);
      } catch {}
    };
    fetchApiSettings();
  }, [brandName, brandLogo, parentAppName]);

  const currentBrandName = (isSidebarMounted ? liveBrandName : (brandName || 'Kitchen Display')) || 'Kitchen Display';
  const currentBrandLogo = isSidebarMounted ? (liveBrandLogo || brandLogo || '') : (brandLogo || '');
  const currentParentName = (isSidebarMounted ? liveParentName : (parentAppName || 'Restaurant POS')) || 'Restaurant POS';

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const navItems: {
    id: KitchenViewType;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number | string;
    badgeColor?: string;
  }[] = [
    {
      id: 'kds',
      label: 'Live KDS Display',
      subtitle: 'Active 3-column ticket queue',
      icon: ChefHat,
      badge: activeCount,
      badgeColor: activeCount > 0 ? 'bg-orange-500 text-white' : 'bg-slate-700 text-slate-300',
    },
    {
      id: 'finished',
      label: 'Finished Orders',
      subtitle: 'Completed & served order archive',
      icon: CheckCircle2,
      badge: servedCount,
      badgeColor: 'bg-emerald-500 text-white font-black',
    },
    {
      id: 'prep-summary',
      label: 'Live Prep Summary',
      subtitle: 'Consolidated batch cooking quantities',
      icon: UtensilsCrossed,
      badge: prepItemsCount > 0 ? `${prepItemsCount} Dishes` : undefined,
      badgeColor: 'bg-indigo-500 text-white',
    },
    {
      id: 'stations',
      label: 'Station Routing',
      subtitle: 'Grill, Curry, Pizza, Fryer lines',
      icon: Layers,
      badge: '5 Stations',
      badgeColor: 'bg-slate-700/60 text-slate-300',
    },
    {
      id: 'analytics',
      label: 'Kitchen Analytics',
      subtitle: 'Prep time & completion speed',
      icon: TrendingUp,
    },
    {
      id: 'settings',
      label: 'KDS Settings',
      subtitle: 'Audio chime, theme & display scale',
      icon: Settings,
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex select-none">
          {/* Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Drawer Sidebar */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className={`relative flex w-80 max-w-[85vw] flex-col justify-between border-r shadow-2xl z-10 ${
              isDark
                ? 'bg-[#0e1422] border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Top Section: Brand & Register Info */}
            <div className="flex flex-col">
              <div
                className={`flex items-center justify-between border-b p-5 ${
                  isDark ? 'border-slate-800/80 bg-slate-900/50' : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/25 overflow-hidden">
                    {isSidebarMounted && currentBrandLogo ? (
                      <img
                        src={currentBrandLogo}
                        alt="Logo"
                        className="h-full w-full object-contain p-1"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <ChefHat className="h-6 w-6 drop-shadow" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-sm font-black tracking-tight flex items-center gap-2">
                      {currentBrandName}
                      <span className="rounded bg-orange-500/20 px-1.5 py-0.5 text-[9px] font-bold text-orange-400 border border-orange-500/30">
                        KDS Pass
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400 font-medium">{currentParentName} • Live Line</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    isDark
                      ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-500 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                  title="Close Menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Realtime Status Indicator Strip */}
              <div
                className={`flex items-center justify-between px-5 py-2.5 border-b text-[11px] font-mono ${
                  isDark ? 'bg-[#0a0f1d] border-slate-800 text-slate-400' : 'bg-slate-100/60 border-slate-200 text-slate-600'
                }`}
              >
                <span className="flex items-center gap-2 font-bold">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                  </span>
                  <span>SUPABASE REALTIME</span>
                </span>
                <span className="text-emerald-500 font-black">ONLINE</span>
              </div>

              {/* Navigation Menu Links */}
              <nav className="space-y-1.5 p-4">
                <p
                  className={`px-3 text-[10px] font-black uppercase tracking-wider font-mono ${
                    isDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  KDS Navigation Pages
                </p>

                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeView === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectView(item.id);
                        onClose();
                      }}
                      className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition duration-150 ${
                        isSelected
                          ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white font-black shadow-md shadow-orange-500/25'
                          : isDark
                          ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : isDark
                              ? 'bg-slate-800 text-slate-400 group-hover:text-white'
                              : 'bg-slate-100 text-slate-600 group-hover:text-slate-900'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold leading-snug">{item.label}</div>
                          <div
                            className={`text-[10px] ${
                              isSelected
                                ? 'text-white/80'
                                : isDark
                                ? 'text-slate-500'
                                : 'text-slate-400'
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        </div>
                      </div>

                      {item.badge !== undefined && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black font-mono shadow-xs ${
                            isSelected ? 'bg-white text-orange-600' : item.badgeColor
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Section: Quick System Controls & External Links */}
            <div
              className={`border-t p-4 space-y-3 ${
                isDark ? 'border-slate-800/80 bg-slate-950/40' : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              {/* Quick Action Buttons Row */}
              <div className="grid grid-cols-3 gap-2">
                {/* Theme Mode Toggle */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-bold transition ${
                    isDark
                      ? 'border-slate-800 bg-slate-900 text-amber-300 hover:bg-slate-800'
                      : 'border-slate-200 bg-white text-indigo-600 hover:bg-slate-100 shadow-xs'
                  }`}
                  title={isDark ? 'Light Mode' : 'Dark Mode'}
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  <span>{isDark ? 'Light' : 'Dark'}</span>
                </button>

                {/* Audio Chime Toggle */}
                <button
                  type="button"
                  onClick={toggleSound}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-bold transition ${
                    soundEnabled
                      ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-400'
                      : isDark
                      ? 'border-slate-800 bg-slate-900 text-slate-500 hover:bg-slate-800'
                      : 'border-slate-200 bg-white text-slate-400 hover:bg-slate-100 shadow-xs'
                  }`}
                  title="Audio alerts"
                >
                  {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  <span>{soundEnabled ? 'Chime ON' : 'Muted'}</span>
                </button>

                {/* Live Sync */}
                <button
                  type="button"
                  onClick={onRefresh}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-2 text-[10px] font-bold transition ${
                    isDark
                      ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-xs'
                  }`}
                  title="Sync Tickets"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
                  <span>Sync</span>
                </button>
              </div>

              {/* End Shift & Logout Action */}
              {onLogout && (
                <div className="pt-2 border-t border-slate-700/30">
                  <button
                    type="button"
                    onClick={onLogout}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border p-2.5 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 ${
                      isDark
                        ? 'border-rose-900/60 bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 hover:text-white'
                        : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-900'
                    }`}
                    title="Logout and return to Login portal"
                  >
                    <LogOut className="h-4 w-4 text-rose-500" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
