'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Menu,
  X,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RefreshCw,
  Printer,
  Check,
  Pause,
  Play,
  Clock,
  ChefHat,
  Flame,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  Sparkles,
  UtensilsCrossed,
  Sun,
  Moon,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { toast } from 'sonner';
import {
  getStoredBrandSettings,
  updateBrowserFavicon,
  updateBrowserTitle,
  subscribeToBrandSettings,
  BrandSettings,
  resolveBrandAssetUrl,
} from '@/utils/brandSync';

const envApiBase = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.VITE_API_BASE_URL;
const isVercelHost =
  typeof window !== 'undefined'
    ? window.location.hostname.endsWith('.vercel.app')
    : Boolean(process.env.VERCEL);
const API_BASE =
  envApiBase && (!isVercelHost || !envApiBase.includes('127.0.0.1'))
    ? envApiBase
    : isVercelHost
      ? 'https://restaurant-backend-iota.vercel.app/api'
      : 'http://127.0.0.1:8000/api';

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number | string;
  product_name?: string;
  notes?: string | null;
  product?: {
    id: number;
    name: string;
    sku: string;
    category?: {
      id: number;
      name: string;
      station?: string | null;
    } | null;
  };
}

export interface KdsOrder {
  id: number;
  order_number: string;
  table_number?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  delivery_address?: string | null;
  notes?: string | null;
  subtotal: number | string;
  grand_total: number | string;
  payment_method: string;
  status: 'Pending' | 'Preparing' | 'In Kitchen' | 'Ready' | 'Completed' | 'Served' | string;
  created_at: string;
  updated_at?: string;
  order_items?: OrderItem[];
}

/**
 * Double-bell kitchen ticket chime with Web Audio API
 */
function playKitchenChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(987.77, ctx.currentTime + 0.12);
    gain1.gain.setValueAtTime(0.4, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.55);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(987.77, ctx.currentTime + 0.14);
    osc2.frequency.exponentialRampToValueAtTime(1318.51, ctx.currentTime + 0.3);
    gain2.gain.setValueAtTime(0.35, ctx.currentTime + 0.14);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.14);
    osc2.stop(ctx.currentTime + 0.7);
  } catch {}
}

/**
 * Dining Table SVG Icon
 */
function TableSvgIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M4 6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6zm7 3h2v10a1 1 0 0 1-2 0V9zm-5 10a1 1 0 0 1-1-1v-4a1 1 0 0 1 2 0v4a1 1 0 0 1-1 1zm12 0a1 1 0 0 1-1-1v-4a1 1 0 0 1 2 0v4a1 1 0 0 1-1 1z" />
    </svg>
  );
}

/**
 * Format elapsed preparation time professionally
 */
function formatSmartElapsedTime(dateStr: string, nowMs: number): string {
  try {
    const created = new Date(dateStr).getTime();
    if (isNaN(created)) return 'Just now';
    const diffSecs = Math.max(0, Math.floor((nowMs - created) / 1000));

    if (diffSecs < 60) return '< 1 min';

    const diffMins = Math.floor(diffSecs / 60);
    if (diffMins < 60) return `${diffMins} mins`;

    const hours = Math.floor(diffMins / 60);
    const remMins = diffMins % 60;
    if (hours < 24) {
      return remMins > 0 ? `${hours}h ${remMins}m` : `${hours}h`;
    }

    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return '5 mins';
  }
}

export default function KitchenDisplaySystemPage() {
  const [orders, setOrders] = useState<KdsOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStation, setSelectedStation] = useState('All Stations');
  const [updatingIds, setUpdatingIds] = useState<Record<number, boolean>>({});
  const [completedItems, setCompletedItems] = useState<Record<string, boolean>>({});
  const [isMounted, setIsMounted] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  // Dynamic Restaurant Brand & Browser Favicon State
  const [brandSettings, setBrandSettings] = useState<BrandSettings>(getStoredBrandSettings);

  const supabaseRef = useRef(createClient());
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Real-time synchronization of brand name, logo, and browser favicon across portals
  useEffect(() => {
    // 1. Initial hydration from local cache
    const initialBrand = getStoredBrandSettings();
    setBrandSettings(initialBrand);
    updateBrowserTitle('Kitchen KDS', initialBrand.restaurantName);
    if (initialBrand.faviconUrl) {
      updateBrowserFavicon(initialBrand.faviconUrl);
    }

    // 2. Fetch latest settings from API in background
    fetch(`${API_BASE}/settings`, { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          const apiName = data.kds_brand_name || data.restaurant_name || data.app_name || data.name;
          const apiLogo = data.app_logo || data.logo_url || data.logo;
          const apiFavicon = data.app_favicon || data.favicon_url || data.favicon || apiLogo;
          if (apiName || apiLogo || apiFavicon) {
            setBrandSettings((prev) => {
              const updated = {
                ...prev,
                restaurantName: apiName || prev.restaurantName,
                restaurantLogo: apiLogo || prev.restaurantLogo,
                faviconUrl: apiFavicon || prev.faviconUrl,
              };
              updateBrowserTitle('Kitchen KDS', updated.restaurantName);
              if (updated.faviconUrl) updateBrowserFavicon(updated.faviconUrl);
              return updated;
            });
          }
        }
      })
      .catch(() => {});

    // 3. Subscribe to real-time updates from Admin Settings (in-tab or across tabs)
    const unsubscribe = subscribeToBrandSettings((updated) => {
      setBrandSettings(updated);
      updateBrowserTitle('Kitchen KDS', updated.restaurantName);
      if (updated.faviconUrl) {
        updateBrowserFavicon(updated.faviconUrl);
      }
    });

    return unsubscribe;
  }, []);

  // Hydration safety & load theme from localStorage
  useEffect(() => {
    setIsMounted(true);
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);

    try {
      const savedTheme = localStorage.getItem('kds_theme') as 'dark' | 'light';
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
        if (savedTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      } else {
        document.documentElement.classList.add('dark');
      }
    } catch {}

    return () => clearInterval(timer);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('kds_theme', nextTheme);
      if (nextTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch {}
    toast.info(`Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} Mode`);
  };

  // Fetch orders from backend API with fallback to direct Supabase
  const fetchKdsOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`${API_BASE}/orders?scope=kitchen&all_cashiers=true`, {
        headers: {
          Accept: 'application/json',
          'X-App-Scope': 'kitchen',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: KdsOrder[] = await res.json();
      setOrders(data || []);
    } catch {
      try {
        const { data, error } = await supabaseRef.current
          .from('orders')
          .select('*, order_items(*, product:products(*, category:categories(*)))')
          .order('id', { ascending: false });
        if (!error && data) {
          setOrders(data as any);
        }
      } catch {
        toast.error('Could not connect to Kitchen order queue.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Silent background sync that checks for new orders from any cashier without UI flickers
  const fetchKdsOrdersSilently = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/orders?scope=kitchen&all_cashiers=true`, {
        headers: {
          Accept: 'application/json',
          'X-App-Scope': 'kitchen',
        },
      });
      if (!res.ok) return;
      const data: KdsOrder[] = await res.json();
      if (Array.isArray(data)) {
        setOrders((prev) => {
          // Detect new orders arrived from any cashier
          const prevIds = new Set(prev.map((o) => o.id));
          const newOrdersIncoming = data.filter((o) => !prevIds.has(o.id));
          if (newOrdersIncoming.length > 0 && prev.length > 0) {
            if (soundEnabledRef.current) {
              playKitchenChime();
            }
            const newest = newOrdersIncoming[0];
            const cashierLabel =
              (newest as any).cashier_name ||
              newest.notes?.match(/\[Cashier:\s*([^\]]+)\]/i)?.[1] ||
              ((newest as any).cashier_id ? `Cashier #${(newest as any).cashier_id}` : 'POS Cashier');
            toast.info(`🔔 New Kitchen Ticket #${newest.order_number || newest.id}!`, {
              description: `${newest.table_number || 'Dine In'} • Placed by ${cashierLabel}`,
              duration: 5000,
            });
          }
          return data;
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchKdsOrders();
    const timer = setInterval(() => {
      fetchKdsOrdersSilently();
    }, 3500);
    return () => clearInterval(timer);
  }, [fetchKdsOrders, fetchKdsOrdersSilently]);

  // Subscribe to Supabase Realtime postgres_changes on 'orders' table
  useEffect(() => {
    const supabase = supabaseRef.current;
    const channel = supabase
      .channel('kds-orders-realtime-live')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        async (payload: any) => {
          if (payload.eventType === 'INSERT') {
            const newRow = payload.new as KdsOrder;
            if (newRow.status === 'Completed' || newRow.status === 'Served' || newRow.status === 'Cancelled') {
              return;
            }

            if (soundEnabledRef.current) {
              playKitchenChime();
            }

            toast.info(`🔔 New Kitchen Ticket #${newRow.order_number || newRow.id}!`, {
              description: newRow.table_number ? `Assigned to ${newRow.table_number}` : 'New order received from POS',
              duration: 5000,
            });

            // Fetch full order with items
            try {
              const res = await fetch(`${API_BASE}/orders/${newRow.id}`);
              if (res.ok) {
                const fullOrder: KdsOrder = await res.json();
                setOrders((prev) => [fullOrder, ...prev.filter((o) => o.id !== fullOrder.id)]);
                return;
              }
            } catch {
              try {
                const { data: items } = await supabase
                  .from('order_items')
                  .select('*, product:products(*, category:categories(*))')
                  .eq('order_id', newRow.id);
                newRow.order_items = (items as any) || [];
              } catch {}
            }

            setOrders((prev) => [newRow, ...prev.filter((o) => o.id !== newRow.id)]);
          } else if (payload.eventType === 'UPDATE') {
            const updatedRow = payload.new as KdsOrder;
            setOrders((prev) =>
              prev.map((ord) => {
                if (ord.id === updatedRow.id) {
                  return {
                    ...ord,
                    ...updatedRow,
                    order_items: ord.order_items || updatedRow.order_items,
                  };
                }
                return ord;
              })
            );
          } else if (payload.eventType === 'DELETE') {
            setOrders((prev) => prev.filter((o) => o.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Update order status via PATCH /api/orders/{id}/status (with Supabase fallback)
  const handleUpdateStatus = async (orderId: number, nextStatus: 'Pending' | 'Preparing' | 'Ready' | 'Served' | 'Completed') => {
    setUpdatingIds((prev) => ({ ...prev, [orderId]: true }));

    // Optimistic UI update
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    );

    try {
      let updatedSuccessfully = false;
      try {
        const res = await fetch(`${API_BASE}/orders/${orderId}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (res.ok) updatedSuccessfully = true;
      } catch {}

      if (!updatedSuccessfully) {
        await supabaseRef.current
          .from('orders')
          .update({ status: nextStatus })
          .eq('id', orderId);
      }

      if (nextStatus === 'Ready') {
        playKitchenChime();
        toast.success(`Ticket #${orderId} marked as Ready! Cashier notified.`, {
          icon: '✅',
          duration: 4000,
        });
      } else if (nextStatus === 'Preparing') {
        toast.info(`Ticket #${orderId} moved to Process.`);
      } else if (nextStatus === 'Served' || nextStatus === 'Completed') {
        toast.success(`Ticket #${orderId} marked as Served.`);
      }
    } catch (err: any) {
      toast.error(`Failed to update status: ${err.message}`);
      fetchKdsOrders();
    } finally {
      setUpdatingIds((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  // Toggle item strike-through checklist
  const toggleItemDone = (key: string) => {
    setCompletedItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  const stations = [
    'All Stations',
    'Grill & Curry Station',
    'Burger & Fryer Station',
    'Pizza Oven',
    'Kitchen',
    'Bar & Counter',
  ];

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      // Search
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchNum = (ord.order_number || '').toLowerCase().includes(q);
        const matchTable = (ord.table_number || '').toLowerCase().includes(q);
        const matchCust = (ord.customer_name || '').toLowerCase().includes(q);
        const matchItem = (ord.order_items || []).some((item) =>
          ((item.product?.name || item.product_name) || '').toLowerCase().includes(q)
        );
        if (!matchNum && !matchTable && !matchCust && !matchItem) return false;
      }

      // Station
      if (selectedStation !== 'All Stations') {
        const hasStation = (ord.order_items || []).some((item) => {
          const st = item.product?.category?.station || item.product?.category?.name || 'Kitchen';
          return st.toLowerCase() === selectedStation.toLowerCase();
        });
        if (!hasStation) return false;
      }

      return true;
    });
  }, [orders, searchQuery, selectedStation]);

  // Group filtered orders into New, Process, Ready, and Served
  const newOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === 'Pending' || !o.status),
    [filteredOrders]
  );
  const processOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === 'Preparing' || o.status === 'In Kitchen'),
    [filteredOrders]
  );
  const readyOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === 'Ready'),
    [filteredOrders]
  );
  const servedCount = useMemo(
    () => orders.filter((o) => o.status === 'Completed' || o.status === 'Served' || o.status === 'Delivered').length,
    [orders]
  );

  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen w-screen font-sans select-none antialiased flex flex-col transition-colors duration-200 ${
        isDark ? 'bg-[#0b0f19] text-slate-100' : 'bg-[#f1f5f9] text-slate-900'
      }`}
    >
      {/* 1. Executive Top Header Bar */}
      <header
        className={`flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 border-b shadow-md transition-colors duration-200 ${
          isDark
            ? 'bg-[#111726] border-slate-800/80 shadow-black/30'
            : 'bg-white border-slate-200 shadow-slate-200/50'
        }`}
      >
        {/* Left Side: Menu, Brand Badge & Connectivity Beacon */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition border shadow-xs cursor-pointer active:scale-95 ${
              isDark
                ? 'bg-slate-800 text-slate-200 border-slate-700/60 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
            title="Menu & Controls"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Dynamic Restaurant Brand & Register Badge */}
          <div
            className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2 shadow-xs transition ${
              isDark
                ? 'bg-slate-800/80 border-slate-700/60'
                : 'bg-slate-100/90 border-slate-200'
            }`}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-md overflow-hidden p-1">
              {brandSettings.restaurantLogo ? (
                <img
                  src={resolveBrandAssetUrl(brandSettings.restaurantLogo)}
                  alt={brandSettings.restaurantName}
                  className="h-full w-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <ChefHat className="h-5 w-5 drop-shadow" />
              )}
            </div>
            <div className="flex flex-col">
              <span
                className={`text-sm font-black tracking-wide leading-tight flex items-center gap-2 ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {brandSettings.restaurantName || 'SanPOS'}
                <span className="text-[10px] font-bold text-orange-400 bg-orange-950/60 border border-orange-800/60 px-1.5 py-0.2 rounded">
                  Kitchen KDS
                </span>
              </span>
              <span
                className={`text-xs font-medium leading-tight ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {brandSettings.tagline || 'Live Order Station • Realtime Sync'}
              </span>
            </div>
          </div>

          {/* Realtime Live Pulse Badge */}
          <div
            className={`hidden lg:flex items-center gap-2 rounded-full border px-3 py-1 ${
              isDark
                ? 'bg-emerald-950/60 border-emerald-500/30 text-emerald-400'
                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider font-mono">
              Realtime Active
            </span>
          </div>
        </div>

        {/* Right Side: Dark/Light Mode Button & Status Metric Badges */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          
          {/* THEME TOGGLE BUTTON IN NAVBAR (Icon Only) */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-all shadow-sm border cursor-pointer active:scale-95 ${
              isDark
                ? 'bg-slate-800 text-amber-300 border-slate-700/80 hover:bg-slate-700 hover:text-amber-200 shadow-black/20'
                : 'bg-slate-100 text-indigo-600 border-slate-300/80 hover:bg-slate-200/90 shadow-slate-200'
            }`}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? (
              <Sun className="h-5 w-5 text-amber-400 stroke-[2.2]" />
            ) : (
              <Moon className="h-5 w-5 text-indigo-600 stroke-[2.2]" />
            )}
          </button>

          {/* 1. New (Red) Pill */}
          <div className="flex h-13 min-w-[76px] sm:min-w-[84px] flex-col items-center justify-center rounded-xl bg-rose-600 text-white shadow-md shadow-rose-950/20 border border-rose-500/30 transition">
            <span className="text-lg font-black leading-none font-mono">
              {newOrders.length}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider mt-0.5">
              NEW
            </span>
          </div>

          {/* 2. Process (Yellow) Pill */}
          <div className="flex h-13 min-w-[76px] sm:min-w-[84px] flex-col items-center justify-center rounded-xl bg-amber-400 text-slate-950 shadow-md shadow-amber-950/20 border border-amber-300 transition">
            <span className="text-lg font-black leading-none font-mono text-slate-950">
              {processOrders.length}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider mt-0.5 text-slate-900">
              PROCESS
            </span>
          </div>

          {/* 3. Ready (Green) Pill */}
          <div className="flex h-13 min-w-[76px] sm:min-w-[84px] flex-col items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-950/20 border border-emerald-500/30 transition">
            <span className="text-lg font-black leading-none font-mono">
              {readyOrders.length}
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider mt-0.5">
              READY
            </span>
          </div>

          {/* 4. Served (Slate) Pill */}
          <div
            className={`flex h-13 min-w-[76px] sm:min-w-[84px] flex-col items-center justify-center rounded-xl shadow-md border transition ${
              isDark
                ? 'bg-slate-800 text-slate-200 border-slate-700/80'
                : 'bg-slate-200 text-slate-800 border-slate-300'
            }`}
          >
            <span className="text-lg font-black leading-none font-mono">
              {servedCount}
            </span>
            <span
              className={`text-[10px] font-black uppercase tracking-wider mt-0.5 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              SERVED
            </span>
          </div>
        </div>
      </header>

      {/* 2. Secondary Filter & Action Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-6 py-2.5 border-b text-xs transition-colors duration-200 ${
          isDark
            ? 'bg-[#0e1422] border-slate-800'
            : 'bg-slate-100/90 border-slate-200'
        }`}
      >
        {/* Station Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1">
          <span
            className={`font-bold mr-1 flex items-center gap-1 ${
              isDark ? 'text-slate-500' : 'text-slate-600'
            }`}
          >
            <Filter className="h-3.5 w-3.5" /> Station:
          </span>
          {stations.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSelectedStation(st)}
              className={`rounded-lg px-3 py-1 font-bold transition whitespace-nowrap cursor-pointer ${
                selectedStation === st
                  ? 'bg-orange-500 text-white shadow-sm'
                  : isDark
                  ? 'bg-slate-800/80 text-slate-400 border border-slate-700/60 hover:text-white hover:border-slate-600'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 shadow-xs'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search & Utility Controls */}
        <div className="flex items-center gap-2.5">
          <div className="relative w-52 sm:w-60">
            <Search
              className={`absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            />
            <input
              type="text"
              placeholder="Search table, ticket, item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-lg border py-1 pl-8 pr-2.5 text-xs font-medium focus:border-orange-500 focus:outline-none transition ${
                isDark
                  ? 'border-slate-700 bg-slate-800/90 text-white placeholder:text-slate-500'
                  : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 shadow-xs'
              }`}
            />
          </div>

          {/* Sound Mute/Unmute */}
          <button
            type="button"
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              toast.info(soundEnabled ? 'Kitchen chime muted' : 'Kitchen chime enabled');
            }}
            className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-bold transition cursor-pointer ${
              soundEnabled
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-400'
                : isDark
                ? 'border-slate-700 bg-slate-800 text-slate-400'
                : 'border-slate-300 bg-white text-slate-600 shadow-xs'
            }`}
            title="Audio alerts"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          {/* Refresh / Sync */}
          <button
            type="button"
            onClick={fetchKdsOrders}
            className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-bold transition cursor-pointer ${
              isDark
                ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300'
                : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700 shadow-xs'
            }`}
            title="Sync tickets"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-bold transition cursor-pointer ${
              isDark
                ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300'
                : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700 shadow-xs'
            }`}
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* 3. Main 3-Column Ticket Board Canvas */}
      <main className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start max-w-[1720px] mx-auto">
          
          {/* COLUMN 1: NEW (Crimson / Coral Red Header Tickets) */}
          <div className="flex flex-col gap-5">
            <div
              className={`flex items-center justify-between pb-2 border-b ${
                isDark ? 'border-rose-500/20' : 'border-rose-300'
              }`}
            >
              <span
                className={`text-xs font-black tracking-wider uppercase flex items-center gap-2 ${
                  isDark ? 'text-rose-400' : 'text-rose-600'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                Pending Orders
              </span>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${
                  isDark
                    ? 'text-rose-300 bg-rose-950/60 border-rose-800/60'
                    : 'text-rose-700 bg-rose-50 border-rose-200'
                }`}
              >
                {newOrders.length}
              </span>
            </div>

            {newOrders.length === 0 ? (
              <div
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition ${
                  isDark
                    ? 'border-slate-800/80 text-slate-500'
                    : 'border-slate-300 bg-white/70 text-slate-400 shadow-xs'
                }`}
              >
                <UtensilsCrossed className="h-10 w-10 mb-2 stroke-1 opacity-70" />
                <p
                  className={`text-sm font-bold ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  No New Orders
                </p>
                <p className="text-xs opacity-75 mt-1 max-w-[220px]">
                  Orders submitted at POS will arrive here immediately
                </p>
              </div>
            ) : (
              newOrders.map((order) => (
                <ProfessionalOrderCard
                  key={order.id}
                  order={order}
                  variant="new"
                  isDark={isDark}
                  isUpdating={!!updatingIds[order.id]}
                  completedItems={completedItems}
                  onToggleItem={toggleItemDone}
                  isMounted={isMounted}
                  nowMs={nowMs}
                  onStart={() => handleUpdateStatus(order.id, 'Preparing')}
                />
              ))
            )}
          </div>

          {/* COLUMN 2: PROCESS (Warm Amber Header Tickets) */}
          <div className="flex flex-col gap-5">
            <div
              className={`flex items-center justify-between pb-2 border-b ${
                isDark ? 'border-amber-500/20' : 'border-amber-300'
              }`}
            >
              <span
                className={`text-xs font-black tracking-wider uppercase flex items-center gap-2 ${
                  isDark ? 'text-amber-400' : 'text-amber-700'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                In Preparation
              </span>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${
                  isDark
                    ? 'text-amber-300 bg-amber-950/60 border-amber-800/60'
                    : 'text-amber-800 bg-amber-50 border-amber-200'
                }`}
              >
                {processOrders.length}
              </span>
            </div>

            {processOrders.length === 0 ? (
              <div
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition ${
                  isDark
                    ? 'border-slate-800/80 text-slate-500'
                    : 'border-slate-300 bg-white/70 text-slate-400 shadow-xs'
                }`}
              >
                <Flame className="h-10 w-10 mb-2 stroke-1 opacity-70" />
                <p
                  className={`text-sm font-bold ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  No Active Cooking
                </p>
                <p className="text-xs opacity-75 mt-1 max-w-[220px]">
                  Click "Start" on incoming tickets to begin prep
                </p>
              </div>
            ) : (
              processOrders.map((order) => (
                <ProfessionalOrderCard
                  key={order.id}
                  order={order}
                  variant="process"
                  isDark={isDark}
                  isUpdating={!!updatingIds[order.id]}
                  completedItems={completedItems}
                  onToggleItem={toggleItemDone}
                  isMounted={isMounted}
                  nowMs={nowMs}
                  onPause={() => handleUpdateStatus(order.id, 'Pending')}
                  onFinish={() => handleUpdateStatus(order.id, 'Ready')}
                />
              ))
            )}
          </div>

          {/* COLUMN 3: READY (Emerald Green Header Tickets) */}
          <div className="flex flex-col gap-5">
            <div
              className={`flex items-center justify-between pb-2 border-b ${
                isDark ? 'border-emerald-500/20' : 'border-emerald-300'
              }`}
            >
              <span
                className={`text-xs font-black tracking-wider uppercase flex items-center gap-2 ${
                  isDark ? 'text-emerald-400' : 'text-emerald-700'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Ready at Pass
              </span>
              <span
                className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${
                  isDark
                    ? 'text-emerald-300 bg-emerald-950/60 border-emerald-800/60'
                    : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                }`}
              >
                {readyOrders.length}
              </span>
            </div>

            {readyOrders.length === 0 ? (
              <div
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition ${
                  isDark
                    ? 'border-slate-800/80 text-slate-500'
                    : 'border-slate-300 bg-white/70 text-slate-400 shadow-xs'
                }`}
              >
                <CheckCircle2 className="h-10 w-10 mb-2 stroke-1 opacity-70" />
                <p
                  className={`text-sm font-bold ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  Pass is Clear
                </p>
                <p className="text-xs opacity-75 mt-1 max-w-[220px]">
                  Completed tickets awaiting expediter pickup appear here
                </p>
              </div>
            ) : (
              readyOrders.map((order) => (
                <ProfessionalOrderCard
                  key={order.id}
                  order={order}
                  variant="ready"
                  isDark={isDark}
                  isUpdating={!!updatingIds[order.id]}
                  completedItems={completedItems}
                  onToggleItem={toggleItemDone}
                  isMounted={isMounted}
                  nowMs={nowMs}
                  onPrint={() => {
                    if (typeof window !== 'undefined') {
                      window.print();
                    }
                  }}
                  onServed={() => handleUpdateStatus(order.id, 'Served')}
                />
              ))
            )}
          </div>

        </div>
      </main>

    </div>
  );
}

/**
 * High-End Professional Order Ticket Card
 */
interface ProfessionalOrderCardProps {
  order: KdsOrder;
  variant: 'new' | 'process' | 'ready';
  isDark: boolean;
  isUpdating: boolean;
  completedItems: Record<string, boolean>;
  onToggleItem: (key: string) => void;
  isMounted: boolean;
  nowMs: number;
  onStart?: () => void;
  onPause?: () => void;
  onFinish?: () => void;
  onPrint?: () => void;
  onServed?: () => void;
}

function ProfessionalOrderCard({
  order,
  variant,
  isDark,
  isUpdating,
  completedItems,
  onToggleItem,
  isMounted,
  nowMs,
  onStart,
  onPause,
  onFinish,
  onPrint,
  onServed,
}: ProfessionalOrderCardProps) {
  // Smart elapsed time
  const elapsedTimeStr = useMemo(() => {
    if (!isMounted || !nowMs) return '2 mins';
    return formatSmartElapsedTime(order.created_at, nowMs);
  }, [order.created_at, isMounted, nowMs]);

  // Formatted creation time
  const formattedTime = useMemo(() => {
    if (!isMounted) {
      return order.created_at ? order.created_at.slice(11, 16) : '01:52 PM';
    }
    try {
      const d = new Date(order.created_at);
      return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return '01:52 PM';
    }
  }, [order.created_at, isMounted]);

  // Table Label
  const tableText = useMemo(() => {
    if (!order.table_number || order.table_number.toLowerCase().includes('takeaway') || order.table_number.toLowerCase().includes('to go')) {
      return 'Table 0';
    }
    if (/^\d+$/.test(order.table_number.trim())) {
      return `Table ${order.table_number.trim()}`;
    }
    return order.table_number;
  }, [order.table_number]);

  // Order Type (Dine In vs Takeaway)
  const orderType = useMemo(() => {
    if (!order.table_number || order.table_number.toLowerCase().includes('takeaway') || order.table_number.toLowerCase().includes('to go')) {
      return 'Takeaway';
    }
    return 'Dine In';
  }, [order.table_number]);

  const displayOrderNum = useMemo(() => {
    return order.order_number || `#${order.id}`;
  }, [order.order_number, order.id]);

  const cashierLabel = useMemo(() => {
    return (
      (order as any).cashier_name ||
      order.notes?.match(/\[Cashier:\s*([^\]]+)\]/i)?.[1] ||
      ((order as any).cashier_id ? `Cashier #${(order as any).cashier_id}` : null)
    );
  }, [order]);

  const items = order.order_items || [];

  return (
    <div
      className={`flex flex-col rounded-2xl bg-white shadow-xl overflow-hidden transition-all duration-200 hover:shadow-2xl border ${
        isDark ? 'border-slate-800 shadow-black/40' : 'border-slate-200 shadow-slate-300/50'
      }`}
    >
      {/* 1. Header Banner */}
      {variant === 'new' && (
        <div className="bg-gradient-to-r from-rose-600 to-red-600 p-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-black text-sm tracking-tight">
              <TableSvgIcon className="h-4 w-4 fill-white" />
              <span>{tableText}</span>
            </div>
            <span className="rounded-full border border-white/80 px-2.5 py-0.5 text-[11px] font-bold">
              {orderType}
            </span>
          </div>

          <div className="mt-1 flex items-center justify-between gap-1">
            <p className="font-mono font-black text-sm tracking-wide">
              Order {displayOrderNum}
            </p>
            {cashierLabel && (
              <span className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wide">
                👤 {cashierLabel}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-white/90">
            <span>{formattedTime}</span>
            <span className="bg-white/20 px-2 py-0.5 rounded font-mono">{elapsedTimeStr}</span>
          </div>
        </div>
      )}

      {variant === 'process' && (
        <div className="bg-gradient-to-r from-amber-400 to-amber-500 p-4 text-slate-950">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-black text-sm tracking-tight text-slate-950">
              <TableSvgIcon className="h-4 w-4 fill-slate-950" />
              <span>{tableText}</span>
            </div>
            <span className="rounded-full border border-slate-950/80 px-2.5 py-0.5 text-[11px] font-black text-slate-950">
              {orderType}
            </span>
          </div>

          <div className="mt-1 flex items-center justify-between gap-1">
            <p className="font-mono font-black text-sm tracking-wide text-slate-950">
              Order {displayOrderNum}
            </p>
            {cashierLabel && (
              <span className="inline-flex items-center gap-1 rounded-md bg-black/15 px-2 py-0.5 text-[10px] font-black tracking-wide text-slate-950">
                👤 {cashierLabel}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center justify-between text-xs font-black text-slate-900">
            <span>{formattedTime}</span>
            <span className="bg-black/15 px-2 py-0.5 rounded font-mono">{elapsedTimeStr}</span>
          </div>
        </div>
      )}

      {variant === 'ready' && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-black text-sm tracking-tight">
              <TableSvgIcon className="h-4 w-4 fill-white" />
              <span>{tableText}</span>
            </div>
            <span className="rounded-full border border-white/80 px-2.5 py-0.5 text-[11px] font-bold">
              {orderType}
            </span>
          </div>

          <div className="mt-1 flex items-center justify-between gap-1">
            <p className="font-mono font-black text-sm tracking-wide">
              Order {displayOrderNum}
            </p>
            {cashierLabel && (
              <span className="inline-flex items-center gap-1 rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wide">
                👤 {cashierLabel}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center justify-between text-xs font-semibold text-white/90">
            <span>{formattedTime}</span>
            <span className="bg-white/20 px-2 py-0.5 rounded font-mono">{elapsedTimeStr}</span>
          </div>
        </div>
      )}

      {/* 2. Itemized Food Order List */}
      <div className="p-4 flex-1 space-y-3 bg-white">
        {items.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2">No dish items listed</p>
        ) : (
          items.map((item, idx) => {
            const itemKey = `${order.id}-${item.id || idx}`;
            const isDone = !!completedItems[itemKey];
            const prodName = item.product?.name || item.product_name || `Dish Item #${item.product_id}`;
            const category = item.product?.category?.name || 'Kitchen';

            return (
              <div
                key={item.id || idx}
                onClick={() => onToggleItem(itemKey)}
                className={`flex items-start gap-3 text-sm cursor-pointer select-none transition ${
                  isDone ? 'opacity-35 line-through' : 'hover:text-orange-600'
                }`}
              >
                {/* Quantity Badge */}
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-black font-mono text-slate-800 border border-slate-200">
                  {item.quantity}x
                </span>

                {/* Dish Name & Modifier */}
                <div className="flex-1">
                  <p className="font-bold text-slate-900 leading-tight">
                    {prodName}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 leading-tight mt-0.5">
                    {category}
                  </p>
                </div>

                {/* Micro Checkmark Indicator */}
                {isDone && (
                  <span className="shrink-0 text-emerald-600 font-bold text-xs mt-0.5">
                    ✓
                  </span>
                )}
              </div>
            );
          })
        )}

        {/* Customer Kitchen Notes (if any) */}
        {order.notes && (
          <div className="mt-2.5 rounded-xl bg-amber-50 border border-amber-200/80 p-2.5 text-xs text-amber-900">
            <span className="font-bold flex items-center gap-1 text-amber-800">
              <AlertCircle className="h-3 w-3 shrink-0" /> Special Instruction:
            </span>
            <p className="italic text-slate-700 mt-0.5 font-medium pl-4">{order.notes}</p>
          </div>
        )}
      </div>

      {/* 3. Action Buttons */}
      <div className="p-4 pt-2 bg-white border-t border-slate-100">
        
        {/* NEW CARD BUTTONS: [Start] | [Finish] (disabled) */}
        {variant === 'new' && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isUpdating}
              onClick={onStart}
              className="flex items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 py-2.5 px-4 text-xs font-black text-white shadow-sm transition cursor-pointer"
            >
              Start
            </button>
            <button
              type="button"
              disabled
              className="flex items-center justify-center rounded-xl bg-slate-100 py-2.5 px-4 text-xs font-black text-slate-400 cursor-not-allowed"
            >
              Finish
            </button>
          </div>
        )}

        {/* PROCESS CARD BUTTONS: [Pause] | [Finish] */}
        {variant === 'process' && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isUpdating}
              onClick={onPause}
              className="flex items-center justify-center rounded-xl bg-slate-200 hover:bg-slate-300 active:scale-95 py-2.5 px-4 text-xs font-black text-slate-700 transition cursor-pointer"
            >
              Pause
            </button>
            <button
              type="button"
              disabled={isUpdating}
              onClick={onFinish}
              className="flex items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 py-2.5 px-4 text-xs font-black text-white shadow-sm transition cursor-pointer"
            >
              Finish
            </button>
          </div>
        )}

        {/* READY CARD BUTTONS: [Print] + [Mark as Served] */}
        {variant === 'ready' && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={isUpdating}
              onClick={onPrint}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-95 py-2.5 px-4 text-xs font-black text-slate-800 transition cursor-pointer border border-slate-200"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            {onServed && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={onServed}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-700 text-center py-1 cursor-pointer transition"
              >
                ✓ Mark as Served & Clear
              </button>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
