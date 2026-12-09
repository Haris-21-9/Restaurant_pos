'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useSWR from 'swr';
import {
  LayoutGrid,
  BarChart2,
  Bell,
  Settings,
  Sun,
  Moon,
  LogOut,
  User,
  ChefHat,
  Grid2X2,
  ClipboardList,
  Sparkles,
  ExternalLink,
  Shield,
  Layers,
} from 'lucide-react';
import { useCart, NavbarTab } from '@/context/CartContext';
import { fetcher } from '@/lib/fetcher';
import { resolveBrandAssetUrl } from '@/utils/brandSync';

export default function TopHeader() {
  const {
    activeNavbarTab,
    setActiveNavbarTab,
    cashierName,
    cashierRole,
    cashierAvatar,
    cashierInitials,
    theme,
    toggleTheme,
    unreadNotificationsCount,
    restaurantName,
    restaurantLogo,
    endShiftAndLogout,
    openLogoutModal,
  } = useCart();

  const [isAppMenuOpen, setIsAppMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const appMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Dynamic live brand settings from Central Admin API (/api/settings)
  const { data: apiSettings } = useSWR<any>('/api/settings', fetcher, {
    revalidateOnFocus: true,
    refreshInterval: 6000,
  });

  const activeBrandName =
    apiSettings?.pos_brand_name ||
    apiSettings?.restaurant_name ||
    apiSettings?.app_name ||
    restaurantName ||
    'DreamsPOS';

  const activeBrandLogo = resolveBrandAssetUrl(
    apiSettings?.app_logo ||
    apiSettings?.logo_url ||
    apiSettings?.logo ||
    apiSettings?.restaurantLogo ||
    restaurantLogo ||
    ''
  );

  const [logoError, setLogoError] = useState(false);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (appMenuRef.current && !appMenuRef.current.contains(e.target as Node)) {
        setIsAppMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const appModules = [
    { id: 'pos' as NavbarTab, label: 'POS Terminal', desc: 'Cashier checkout & billing', icon: Layers, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400' },
    { id: 'orders' as NavbarTab, label: 'Orders Queue', desc: 'Live kitchen & pickup status', icon: ClipboardList, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400' },
    { id: 'kitchen' as NavbarTab, label: 'Kitchen (KDS)', desc: 'Cook display station', icon: ChefHat, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400' },
    { id: 'table' as NavbarTab, label: 'Table Floor', desc: 'Seating & reservation zones', icon: Grid2X2, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400' },
    { id: 'settings' as NavbarTab, label: 'Settings', desc: 'Printers, taxes & hardware', icon: Settings, color: 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300' },
  ];

  return (
    <header className="relative flex h-16 w-full shrink-0 items-center justify-between border-b border-slate-200/90 bg-white px-5 select-none z-30 transition-colors dark:border-slate-800 dark:bg-slate-900 shadow-2xs">
      {/* 1. Left Side: Brand Logo & 9-Dots App Switcher */}
      <div className="flex items-center gap-3">
        {/* DreamsPOS Styled Logo */}
        <div
          onClick={() => setActiveNavbarTab('pos')}
          className="flex items-center gap-2.5 cursor-pointer group"
          title={`${activeBrandName} Terminal`}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-400 p-0.5 shadow-sm shadow-blue-500/20">
            <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-white dark:bg-slate-900 overflow-hidden">
              {activeBrandLogo && !logoError ? (
                <img
                  src={activeBrandLogo}
                  alt={activeBrandName}
                  className="h-full w-full object-contain p-1"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="flex items-center justify-center font-black text-blue-600 text-sm font-sans tracking-tight">
                  <span className="text-orange-500">D</span>
                  <span className="text-blue-600">P</span>
                </div>
              )}
            </div>
          </div>

          <div className="hidden sm:flex flex-col">
            <div className="flex items-center gap-1">
              <span className="text-base font-black tracking-tight text-slate-900 dark:text-white font-sans group-hover:text-blue-600 transition-colors">
                {activeBrandName}
              </span>
              <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800">
                POS
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium -mt-0.5">
              Restaurant Terminal
            </span>
          </div>
        </div>

        {/* 9-Dots App Switcher Button */}
        <div className="relative" ref={appMenuRef}>
          <button
            type="button"
            onClick={() => setIsAppMenuOpen((prev) => !prev)}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-150 ${
              isAppMenuOpen
                ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 shadow-xs'
                : 'border-slate-200/80 bg-slate-50/80 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
            }`}
            title="App Switcher & Navigation"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>

          {/* App Switcher Dropdown Modal */}
          <AnimatePresence>
            {isAppMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50"
              >
                <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider font-mono">
                    Terminal Apps
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">Quick Switch</span>
                </div>

                <div className="space-y-1">
                  {appModules.map((mod) => {
                    const Icon = mod.icon;
                    const isActive = activeNavbarTab === mod.id;

                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => {
                          setActiveNavbarTab(mod.id);
                          setIsAppMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 rounded-xl p-2 text-left transition-all ${
                          isActive
                            ? 'bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${mod.color}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              {mod.label}
                            </span>
                            {isActive && (
                              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-400 truncate">
                            {mod.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 2. Center: INTENTIONALLY EMPTY (User explicitly requested: in navbar dont add these any pages btn and link as show in 2nd image) */}
      <div className="flex-1" />

      {/* 3. Right Side: Quick Action Icons & Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Orders / Report Quick Action */}
        <button
          type="button"
          onClick={() => setActiveNavbarTab(activeNavbarTab === 'orders' ? 'pos' : 'orders')}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-150 ${
            activeNavbarTab === 'orders'
              ? 'border-blue-500 bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 shadow-xs'
              : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
          }`}
          title="Live Orders & Daily Report"
        >
          <BarChart2 className="h-4 w-4" />
        </button>

        {/* Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 transition-all duration-150 shadow-2xs dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400 transition-transform duration-200 hover:rotate-45" />
          ) : (
            <Moon className="h-4 w-4 text-slate-600 transition-transform duration-200 hover:-rotate-12 dark:text-slate-300" />
          )}
        </button>

        {/* Notifications Bell Button with Badge */}
        <button
          type="button"
          onClick={() => setActiveNavbarTab(activeNavbarTab === 'notifications' ? 'pos' : 'notifications')}
          className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-150 shadow-2xs ${
            activeNavbarTab === 'notifications'
              ? 'border-blue-500 bg-blue-600 text-white shadow-sm shadow-blue-500/30'
              : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
          }`}
          title={
            unreadNotificationsCount > 0
              ? `${unreadNotificationsCount} Unread Notifications`
              : 'Notifications'
          }
        >
          <Bell className="h-4 w-4" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white ring-2 ring-white dark:ring-slate-900">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* Settings Button */}
        <button
          type="button"
          onClick={() => setActiveNavbarTab(activeNavbarTab === 'settings' ? 'pos' : 'settings')}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-150 shadow-2xs ${
            activeNavbarTab === 'settings'
              ? 'border-blue-500 bg-blue-600 text-white shadow-sm shadow-blue-500/30'
              : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300'
          }`}
          title="Terminal Settings & Hardware"
        >
          <Settings className="h-4 w-4" />
        </button>

        {/* Cashier Profile Avatar & Dropdown */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setIsProfileMenuOpen((prev) => !prev)}
            className={`group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full overflow-hidden transition-all duration-150 cursor-pointer ${
              isProfileMenuOpen || activeNavbarTab === 'profile'
                ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 shadow-md shadow-blue-500/25'
                : 'border-2 border-slate-200 hover:border-blue-400 dark:border-slate-700'
            }`}
            title={`Logged in as ${cashierName} (${cashierRole})`}
          >
            {cashierAvatar ? (
              <img
                src={cashierAvatar}
                alt={cashierName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                suppressHydrationWarning
                className="flex h-full w-full items-center justify-center bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-xs"
              >
                {cashierInitials || 'C'}
              </div>
            )}
            <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-slate-900" />
          </button>

          {/* Profile Dropdown Menu */}
          <AnimatePresence>
            {isProfileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50"
              >
                {/* Header User Details */}
                <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full overflow-hidden bg-blue-100 text-blue-700 font-bold shrink-0">
                    {cashierAvatar ? (
                      <img src={cashierAvatar} alt={cashierName} className="h-full w-full object-cover" />
                    ) : (
                      cashierInitials || 'C'
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h5 className="text-xs font-black text-slate-900 dark:text-white truncate">
                      {cashierName}
                    </h5>
                    <span className="inline-block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      {cashierRole}
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    Active
                  </span>
                </div>

                {/* Navigation Items */}
                <div className="py-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNavbarTab('profile');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                  >
                    <User className="h-4 w-4 text-slate-400" />
                    <span>My Shift & Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveNavbarTab('settings');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                  >
                    <Settings className="h-4 w-4 text-slate-400" />
                    <span>Terminal Settings</span>
                  </button>
                </div>

                {/* Logout Button */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileMenuOpen(false);
                      openLogoutModal();
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-600 dark:bg-slate-800/80 dark:hover:bg-rose-950/40 dark:text-slate-300 dark:hover:text-rose-400 py-2 px-3 text-xs font-bold transition cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Logout</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
