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
  LogOut,
  HandPlatter,
  Newspaper,
  Package2,
  ClockAlert,
  CheckCheck,
  Info,
  User,
  Eye,
  RotateCcw,
  ReceiptText,
  Bike,
} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { toast } from 'sonner';
import KitchenSidebar, { KitchenViewType } from '@/components/KitchenSidebar';
import FinishedOrdersView from '@/components/FinishedOrdersView';
import PrepSummaryView from '@/components/PrepSummaryView';
import StationRoutingView from '@/components/StationRoutingView';
import KitchenAnalyticsView from '@/components/KitchenAnalyticsView';
import KdsSettingsView from '@/components/KdsSettingsView';
import KitchenProfileWidget from '@/components/KitchenProfileWidget';
import { useKitchenWorkspace } from '@/hooks/useKitchenWorkspace';
import AdminKitchenBanner from '@/components/AdminAccessBanner/AdminKitchenBanner';
import { resolveKitchenAssetUrl } from '@/components/KitchenBrandingProvider';

const envKdsApi = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.VITE_API_BASE_URL;
const isVercelKds =
  typeof window !== 'undefined'
    ? window.location.hostname.endsWith('.vercel.app')
    : Boolean(process.env.VERCEL);
const API_BASE =
  envKdsApi && (!isVercelKds || (!envKdsApi.includes('127.0.0.1') && !envKdsApi.includes('localhost')))
    ? envKdsApi
    : isVercelKds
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
  cashier_id?: number | null;
  cashier_name?: string | null;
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
 * Cloche / Hand Platter Serving Icon (DreamsPOS Reference)
 */
function ClocheIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M2 18h20" />
      <path d="M20 18a8 8 0 0 0-16 0" />
      <path d="M12 6V4" />
      <circle cx="12" cy="3.5" r="1" fill="currentColor" />
      <path d="M7 21h10" />
    </svg>
  );
}

/**
 * Food Dietary Square-Dot Symbol (Veg/Non-Veg - DreamsPOS Style)
 */
function FoodDietaryDot({
  isVeg,
  name = '',
  notes = '',
}: {
  isVeg?: boolean;
  name?: string;
  notes?: string;
}) {
  let isNonVeg = false;
  if (typeof isVeg === 'boolean') {
    isNonVeg = !isVeg;
  } else {
    const combined = (name + ' ' + notes).toLowerCase();
    isNonVeg =
      combined.includes('chicken') ||
      combined.includes('meat') ||
      combined.includes('beef') ||
      combined.includes('lamb') ||
      combined.includes('fish') ||
      combined.includes('skewer') ||
      combined.includes('roll') ||
      combined.includes('taco') ||
      combined.includes('pizza') ||
      combined.includes('spicy') ||
      combined.includes('pork') ||
      combined.includes('bacon');
  }

  return (
    <span
      className={`inline-flex items-center justify-center w-3 h-3 border rounded-[2px] p-[1px] shrink-0 mt-0.5 ${
        isNonVeg ? 'border-rose-600' : 'border-emerald-600'
      }`}
      title={isNonVeg ? 'Non-Vegetarian' : 'Vegetarian'}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isNonVeg ? 'bg-rose-600' : 'bg-emerald-600'
        }`}
      />
    </span>
  );
}

/**
 * Exact DreamsPOS Demo Tickets (Synchronized with DreamsPOS kitchen.html reference)
 */
export const DREAMSPOS_DEMO_ORDERS: (KdsOrder & {
  formatted_time?: string;
  token_no?: string;
  target_time?: number;
  progress_percent?: number;
  delayed_text?: string;
  served_text?: string;
  is_demo?: boolean;
})[] = [];

/**
 * Format active cooking seconds into MM:SS
 */
function formatSecondsToTimer(sec: number): string {
  const mins = Math.floor(sec / 60);
  const remSecs = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`;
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
  const kitchenWorkspace = useKitchenWorkspace();
  const [activeView, setActiveView] = useState<KitchenViewType>('kds');
  const [orders, setOrders] = useState<KdsOrder[]>([]);
  const [ridersMap, setRidersMap] = useState<Record<string, { duty_status: string; name: string }>>({
    'rider-4': { duty_status: 'IDLE_WAITING', name: 'Farhan Akhtar' },
    'rider-1': { duty_status: 'IDLE_WAITING', name: 'Bilal Khan' },
    'rider-2': { duty_status: 'BUSY_ON_TRIP', name: 'Zubair Ahmed' },
    'rider-3': { duty_status: 'OFFLINE', name: 'Hamza Tariq' },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  // Synchronize preferences when kitchen workspace hydrates
  useEffect(() => {
    if (kitchenWorkspace.isHydrated) {
      if (kitchenWorkspace.theme) {
        setTheme(kitchenWorkspace.theme);
        if (kitchenWorkspace.theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      if (typeof kitchenWorkspace.soundAlertsEnabled === 'boolean') {
        setSoundEnabled(kitchenWorkspace.soundAlertsEnabled);
      }
      if (kitchenWorkspace.assignedStation && kitchenWorkspace.assignedStation !== 'Main Kitchen') {
        setSelectedStation(kitchenWorkspace.assignedStation);
      }
    }
  }, [
    kitchenWorkspace.isHydrated,
    kitchenWorkspace.theme,
    kitchenWorkspace.soundAlertsEnabled,
    kitchenWorkspace.assignedStation,
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStation, setSelectedStation] = useState('All Stations');
  const [activePrintOrder, setActivePrintOrder] = useState<KdsOrder | null>(null);
  const [activeDetailOrder, setActiveDetailOrder] = useState<KdsOrder | null>(null);
  const [cookingCompletedOrder, setCookingCompletedOrder] = useState<KdsOrder | null>(null);
  const [cookingStartedOrder, setCookingStartedOrder] = useState<KdsOrder | null>(null);
  const [hasLiveOrders, setHasLiveOrders] = useState(false);
  const [updatingIds, setUpdatingIds] = useState<Record<number, boolean>>({});
  const [completedItems, setCompletedItems] = useState<Record<string, boolean>>({});
  const [isMounted, setIsMounted] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const [brandName, setBrandName] = useState('Kitchen Display');
  const [brandLogo, setBrandLogo] = useState('');
  const [parentAppName, setParentAppName] = useState('Restaurant POS');

  const supabaseRef = useRef(createClient());
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Hydration safety & load theme and cached orders from storage
  useEffect(() => {
    setIsMounted(true);
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);

    try {
      const cached = sessionStorage.getItem('kds_cached_orders');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const realOrders = parsed.filter((o: any) => !o.is_demo && o.customer_name !== 'Jennifer Brooks' && o.order_number !== '14751');
          if (realOrders.length > 0) {
            setOrders(realOrders);
            setHasLiveOrders(true);
          } else {
            sessionStorage.removeItem('kds_cached_orders');
          }
        }
      }
    } catch {}

    try {
      const savedLogo = resolveKitchenAssetUrl(localStorage.getItem('kds_brand_logo'));
      if (savedLogo) setBrandLogo(savedLogo);
      const savedName = localStorage.getItem('kds_brand_name');
      if (savedName) setBrandName(savedName);
      const savedParent = localStorage.getItem('kds_parent_app_name');
      if (savedParent) setParentAppName(savedParent);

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

  // Capture incoming authentication token & staff credentials from URL on mount & enforce login protection
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const incomingToken = params.get('token') || params.get('auth_token');
      const incomingName = params.get('user_name') || params.get('name');
      const incomingRole = params.get('user_role') || params.get('role');
      const incomingEmail = params.get('user_email') || params.get('email');
      const incomingCode = params.get('employee_code') || params.get('code');
      const incomingAvatar = params.get('user_avatar') || params.get('avatar');

      if (incomingToken) {
        localStorage.setItem('token', incomingToken);
        localStorage.setItem('auth_token', incomingToken);
        document.cookie = `auth_token=${encodeURIComponent(incomingToken)}; path=/; max-age=86400; SameSite=Lax`;
      }
      if (incomingName) {
        localStorage.setItem('pos_current_cashier', incomingName);
        localStorage.setItem('user_name', incomingName);
      }
      if (incomingRole) {
        localStorage.setItem('pos_current_role', incomingRole);
        localStorage.setItem('user_role', incomingRole);
      }
      if (incomingEmail) {
        localStorage.setItem('pos_current_email', incomingEmail);
        localStorage.setItem('user_email', incomingEmail);
      }
      if (incomingCode) {
        localStorage.setItem('pos_current_code', incomingCode);
        localStorage.setItem('employee_code', incomingCode);
      }
      if (incomingAvatar) {
        localStorage.setItem('pos_current_avatar', incomingAvatar);
      }

      if (incomingName || incomingRole) {
        let currentProfile: any = {};
        try {
          const stored = localStorage.getItem('manager_profile');
          if (stored) currentProfile = JSON.parse(stored);
        } catch {}

        localStorage.setItem(
          'manager_profile',
          JSON.stringify({
            ...currentProfile,
            name: incomingName || currentProfile.name || 'Kitchen Staff',
            role: incomingRole || currentProfile.role || 'Kitchen Staff',
            email: incomingEmail || currentProfile.email || 'kitchen@restaurant.pos',
            employeeCode: incomingCode || currentProfile.employeeCode || 'EMP-KDS-001',
            avatar: incomingAvatar || currentProfile.avatar || '',
            isOnline: true,
          })
        );
      }

      if (incomingToken || incomingName || incomingRole) {
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      }

      // Check if user is authenticated; if not, redirect directly to Login page (unless in Admin Oversight view)
      const activeToken =
        incomingToken ||
        localStorage.getItem('token') ||
        localStorage.getItem('auth_token') ||
        document.cookie
          .split('; ')
          .find((row) => row.startsWith('auth_token='))
          ?.split('=')[1];

      const isAdminView =
        params.get('admin_view') === 'true' ||
        Boolean(params.get('kitchen_user_id'));

      if (!activeToken && !isAdminView) {
        const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
        const isVercel = window.location.hostname.endsWith('.vercel.app');
        const loginUrl =
          envLogin && (!isVercel || !envLogin.includes('localhost'))
            ? envLogin
            : isVercel
              ? 'https://restaurant-login.vercel.app'
              : 'http://localhost:3005';
        window.location.href = `${loginUrl}?redirect=${encodeURIComponent(window.location.origin)}`;
      }
    }
  }, []);

  // Kitchen Terminal Logout Integration - redirects directly to Login page
  const handleKitchenLogout = () => {
    try {
      const token =
        typeof window !== 'undefined'
          ? localStorage.getItem('token') || localStorage.getItem('auth_token')
          : null;
      const envKdsApi =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        process.env.VITE_API_BASE_URL;
      const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
      const backendBase =
        envKdsApi && (!isVercel || !envKdsApi.includes('127.0.0.1'))
          ? envKdsApi
          : isVercel
            ? 'https://restaurant-backend-iota.vercel.app/api'
            : 'http://127.0.0.1:8000/api';

      // Send non-blocking clock-out signal in background
      if (token && typeof window !== 'undefined') {
        fetch(`${backendBase}/shifts/clock-out`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ source: 'kitchen' }),
          keepalive: true,
        }).catch((e) => console.warn('Kitchen shift clock-out notice:', e));
      }
    } catch (err) {
      console.warn('Clock out error:', err);
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user');
        localStorage.removeItem('manager_profile');
        localStorage.removeItem('pos_current_cashier');
        localStorage.removeItem('pos_current_role');
        localStorage.removeItem('pos_current_email');
        localStorage.removeItem('pos_current_code');
        localStorage.removeItem('pos_current_manager_data');
        document.cookie = 'auth_token=; path=/; max-age=0; SameSite=Lax';
        document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';

        const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
        const isVercel = window.location.hostname.endsWith('.vercel.app');
        const loginUrl =
          envLogin && (!isVercel || !envLogin.includes('localhost'))
            ? envLogin
            : isVercel
              ? 'https://restaurant-login.vercel.app'
              : 'http://localhost:3005';
        window.location.href = loginUrl;
      }
    }
  };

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

  // Fetch orders from backend API with fallback to direct Supabase or DreamsPOS demo queue
  const fetchKdsOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(`${API_BASE}/orders?scope=kitchen&all_cashiers=true`, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'X-App-Scope': 'kitchen',
        },
      });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: KdsOrder[] = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setOrders(data);
        setHasLiveOrders(true);
        try {
          sessionStorage.setItem('kds_cached_orders', JSON.stringify(data.slice(0, 30)));
        } catch {}
      } else {
        setOrders([]);
        setHasLiveOrders(false);
      }
    } catch {
      try {
        const { data, error } = await supabaseRef.current
          .from('orders')
          .select('*, order_items(*, product:products(*, category:categories(*)))')
          .in('status', ['Pending', 'Preparing', 'Ready', 'In Kitchen', 'New Order'])
          .order('id', { ascending: false })
          .limit(30);

        if (!error && data && data.length > 0) {
          setOrders(data as any);
          setHasLiveOrders(true);
        } else {
          setOrders([]);
        }
      } catch {
        setOrders([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Silent background sync that checks for new orders from any cashier without UI flickers
  const fetchKdsOrdersSilently = useCallback(async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(`${API_BASE}/orders?scope=kitchen&all_cashiers=true`, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'X-App-Scope': 'kitchen',
        },
      });
      clearTimeout(timeoutId);

      if (!res.ok) return;
      const data: KdsOrder[] = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setOrders((prev) => {
          // Detect new orders arrived from any cashier
          const prevIds = new Set(prev.map((o) => o.id));
          const newOrdersIncoming = data.filter((o) => !prevIds.has(o.id));
          if (newOrdersIncoming.length > 0 && prev.length > 0) {
            if (soundEnabledRef.current) {
              playKitchenChime();
            }
            const newest = newOrdersIncoming[0];
            const cashierLabel = newest.cashier_name || (newest.cashier_id ? `Cashier #${newest.cashier_id}` : 'POS Cashier');
            toast.info(`🔔 New Kitchen Ticket #${newest.order_number || newest.id}!`, {
              description: `${newest.table_number || 'Dine In'} • Placed by ${cashierLabel}`,
              duration: 5000,
            });
          }
          return data;
        });
        setHasLiveOrders(true);
      }
    } catch {}
  }, []);

  // Poll for live cashier orders every 3.5 seconds
  useEffect(() => {
    fetchKdsOrders();
    const pollInterval = setInterval(() => {
      fetchKdsOrdersSilently();
    }, 3500);
    return () => clearInterval(pollInterval);
  }, [fetchKdsOrders, fetchKdsOrdersSilently]);

  // Handler to print thermal Kitchen Order Ticket (KOT)
  const handlePrintKot = (order: KdsOrder) => {
    setActivePrintOrder(order);
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        window.print();
      }
    }, 150);
  };

  // Quick Action: Simulate / Create a live test order from any cashier
  const handleCreateTestCashierOrder = async (cashierId = 1) => {
    try {
      const isC1 = cashierId === 1;
      const guest = isC1 ? 'Marcus Vance' : 'Clara Oswald';
      const tbl = isC1 ? 'Table 3 (Main Hall)' : 'Table 8 (Terrace)';
      toast.info(`Sending test order from Cashier #${cashierId} (${guest})...`);

      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-App-Scope': 'kitchen',
        },
        body: JSON.stringify({
          cashier_id: cashierId,
          table_number: tbl,
          customer_name: guest,
          customer_phone: '555-0144',
          subtotal: 1450,
          tax: 145,
          grand_total: 1595,
          payment_method: 'Cash',
          status: 'Pending',
          notes: `POS order sent by Cashier #${cashierId}`,
          items: [
            { product_id: 4, quantity: 1, unit_price: 1450 }
          ],
        }),
      });

      if (res.ok) {
        const json = await res.json();
        toast.success(`✅ Ticket #${json.order?.order_number || json.order?.id} received from Cashier #${cashierId}!`);
        if (soundEnabledRef.current) {
          playKitchenChime();
        }
        fetchKdsOrdersSilently();
      } else {
        toast.error('Could not submit test cashier order');
      }
    } catch (err: any) {
      toast.error(`Error: ${err.message}`);
    }
  };

  // Fetch Live White-Label Branding Settings from Admin Backend
  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);

        const res = await fetch(`${API_BASE}/settings`, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        clearTimeout(timeoutId);

        if (!res.ok) return;
        const s = await res.json();
        const name =
          s.kitchen_brand_name ||
          s.kds_brand_name ||
          (s.restaurant_name ? `${s.restaurant_name} Kitchen` : '') ||
          (s.app_name ? `${s.app_name} Kitchen` : '') ||
          'Kitchen Display';
        const parent = s.restaurant_name || s.app_name || 'Restaurant POS';
        const logo = resolveKitchenAssetUrl(s.app_logo || s.logo_url || s.logo || s.restaurantLogo || '');
        setBrandName(name);
        setParentAppName(parent);
        if (logo) setBrandLogo(logo);

        try {
          localStorage.setItem('kds_brand_name', name);
          localStorage.setItem('kds_parent_app_name', parent);
          if (logo) localStorage.setItem('kds_brand_logo', logo);
        } catch {}

        // Update Document Title using kitchen_brand_name
        document.title = s.kitchen_brand_name || name;

        // Update Browser Favicon directly
        const fav = resolveKitchenAssetUrl(s.app_favicon || s.app_logo);
        if (fav) {
          try {
            let link = document.querySelector<HTMLLinkElement>("link[rel*='icon'], link[rel='shortcut icon']");
            if (!link) {
              link = document.createElement('link');
              link.rel = 'icon';
              document.head.appendChild(link);
            }
            link.href = fav;
          } catch {}
        }
      } catch {}
    };
    fetchBranding();
  }, []);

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

  // Subscribe to Supabase Realtime changes on 'rider_profiles' table for instant availability badges
  useEffect(() => {
    const supabase = supabaseRef.current;
    const fetchRiders = async () => {
      try {
        const { data } = await supabase.from('rider_profiles').select('*');
        if (data && data.length > 0) {
          const map: Record<string, { duty_status: string; name: string }> = {};
          data.forEach((r: any) => {
            map[r.rider_id] = { duty_status: r.duty_status, name: r.name };
          });
          setRidersMap((prev) => ({ ...prev, ...map }));
        }
      } catch {}
    };

    fetchRiders();

    const channel = supabase
      .channel('kds-rider-profiles-realtime-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rider_profiles' },
        (payload: any) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new;
            if (row && row.rider_id) {
              setRidersMap((prev) => ({
                ...prev,
                [row.rider_id]: { duty_status: row.duty_status, name: row.name },
              }));
            }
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

      const target = orders.find((o) => o.id === orderId) || { id: orderId, order_number: String(orderId) };

      if (!updatedSuccessfully) {
        await supabaseRef.current
          .from('orders')
          .update({
            status: nextStatus,
            kitchen_status: nextStatus === 'Preparing' ? 'PREPARING' : nextStatus === 'Ready' ? 'READY' : nextStatus.toUpperCase(),
          })
          .eq('id', orderId);
      }

      if (nextStatus === 'Ready') {
        playKitchenChime();
        setCardTimers((prev) => ({
          ...prev,
          [orderId]: {
            elapsed: prev[orderId]?.elapsed || 0,
            isRunning: false,
          },
        }));
        setCookingCompletedOrder(target as KdsOrder);

        const targetOrder = target as KdsOrder;
        const isDeliveryOrder =
          Boolean(targetOrder.delivery_address && targetOrder.delivery_address.trim().length > 0) ||
          (targetOrder as any).order_type === 'DELIVERY';

        // Broadcast pickup alert notification for delivery riders & claim pool
        if (isDeliveryOrder) {
          try {
            await supabaseRef.current.from('notifications').insert([
              {
                type: 'DELIVERY_PICKUP',
                station: 'Kitchen KDS',
                ticket_id: String(target.order_number || orderId),
                message: `Delivery Order #${target.order_number || orderId} is cooked & READY for courier pickup!`,
                status: 'pending',
                is_read: false,
              },
            ]);
          } catch (notifErr) {
            console.warn('[Kitchen Bump] Pickup alert notification notice:', notifErr);
          }
        }

        // Live Audit in System Activity Logs
        try {
          await supabaseRef.current.from('system_activity_logs').insert([
            {
              terminal_badge: 'KITCHEN',
              page_name: 'Kitchen Terminal',
              action: `Bumped order #${target.order_number || orderId} to READY${isDeliveryOrder ? ' (Pickup Alert Sent)' : ''}`,
              actor: 'Kitchen Display (KDS)',
              category: 'kitchen',
              route: '/kitchen/kds',
            },
          ]);
        } catch (actErr) {
          console.warn('[Kitchen Bump] System activity log notice:', actErr);
        }

        toast.success(`Ticket #${orderId} marked as Ready!${isDeliveryOrder ? ' Delivery pickup alert sent.' : ' Cashier notified.'}`, {
          icon: '✅',
          duration: 4000,
        });
      } else if (nextStatus === 'Preparing') {
        setCardTimers((prev) => ({
          ...prev,
          [orderId]: {
            elapsed: prev[orderId]?.elapsed || 0,
            isRunning: true,
          },
        }));

        // Log Start Prep to system activity logs
        try {
          await supabaseRef.current.from('system_activity_logs').insert([
            {
              terminal_badge: 'KITCHEN',
              page_name: 'Kitchen Terminal',
              action: `Started cook prep on ticket #${target.order_number || orderId}`,
              actor: 'Kitchen Display (KDS)',
              category: 'kitchen',
              route: '/kitchen/kds',
            },
          ]);
        } catch (actErr) {
          console.warn('[Kitchen Bump] Prep activity log notice:', actErr);
        }

        toast.info(`Ticket #${orderId} moved to Process (Preparing).`);
      } else if (nextStatus === 'Served' || nextStatus === 'Completed') {
        setCardTimers((prev) => ({
          ...prev,
          [orderId]: {
            elapsed: prev[orderId]?.elapsed || 0,
            isRunning: false,
          },
        }));
        toast.success(`Ticket #${orderId} marked as Served.`);
      }
    } catch (err: any) {
      toast.error(`Failed to update status: ${err.message}`);
      fetchKdsOrders();
    } finally {
      setUpdatingIds((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  // Helper to extract clean primary dish title for modal alerts
  const getOrderDishTitle = useCallback((order: KdsOrder | null): string => {
    if (!order) return 'Order';
    if (order.order_items && order.order_items.length > 0) {
      const raw = order.order_items[0].product?.name || order.order_items[0].product_name;
      if (raw) {
        return raw.split(' - ')[0].trim();
      }
    }
    if (order.customer_name && !order.customer_name.toLowerCase().includes('walk in')) {
      return order.customer_name;
    }
    return `Order #${(order.order_number || String(order.id)).replace(/^#/, '')}`;
  }, []);

  // Action: Start Cooking on an order (Starts timer, marks Preparing & triggers Cooking Started modal)
  const handleStartCooking = useCallback(async (order: KdsOrder) => {
    const orderId = order.id;
    setCardTimers((prev) => ({
      ...prev,
      [orderId]: {
        elapsed: prev[orderId]?.elapsed || 0,
        isRunning: true,
      },
    }));

    if (soundEnabledRef.current) {
      playKitchenChime();
    }

    setCookingStartedOrder(order);
    await handleUpdateStatus(orderId, 'Preparing');
  }, []);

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
        const matchCashier = (ord.cashier_name || '').toLowerCase().includes(q);
        const matchItem = (ord.order_items || []).some((item) =>
          ((item.product?.name || item.product_name) || '').toLowerCase().includes(q)
        );
        if (!matchNum && !matchTable && !matchCust && !matchItem && !matchCashier) return false;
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

  // DreamsPOS Quick Status Filter state & Live Cook Timers
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'process' | 'delayed' | 'ready'>('all');
  const [cardTimers, setCardTimers] = useState<Record<number, { elapsed: number; isRunning: boolean }>>({});

  const toggleCardTimer = useCallback((order: KdsOrder) => {
    const orderId = order.id;
    const isCurrentlyRunning = !!cardTimers[orderId]?.isRunning;

    if (!isCurrentlyRunning) {
      // 1. Play clicked: start timer, ensure status is 'Preparing', open Cooking Started popup
      setCardTimers((prev) => ({
        ...prev,
        [orderId]: {
          elapsed: prev[orderId]?.elapsed || 0,
          isRunning: true,
        },
      }));

      if (soundEnabledRef.current) {
        playKitchenChime();
      }

      setCookingStartedOrder(order);

      if (order.status !== 'Preparing' && order.status !== 'In Kitchen') {
        handleUpdateStatus(orderId, 'Preparing');
      }
    } else {
      // 2. Pause clicked: "when again pause btn clcik then popup open as cooking has done"
      setCardTimers((prev) => ({
        ...prev,
        [orderId]: {
          elapsed: prev[orderId]?.elapsed || 0,
          isRunning: false,
        },
      }));

      if (soundEnabledRef.current) {
        playKitchenChime();
      }

      handleUpdateStatus(orderId, 'Ready');
      setCookingCompletedOrder(order);
    }
  }, [cardTimers]);

  // Tick active live cooking timers every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCardTimers((prev) => {
        let hasRunning = false;
        const next = { ...prev };
        Object.keys(next).forEach((key) => {
          const id = Number(key);
          if (next[id]?.isRunning) {
            hasRunning = true;
            next[id] = {
              ...next[id],
              elapsed: next[id].elapsed + 1,
            };
          }
        });
        return hasRunning ? next : prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Group filtered orders strictly into Active New, Process, Ready, and Delayed
  const delayedOrders = useMemo(() => {
    return filteredOrders.filter((o) => {
      const s = (o.status || '').toLowerCase();
      if (s === 'ready' || s === 'completed' || s === 'served') return false;
      if (s === 'delayed' || (o as any).delayed_text) return true;
      const created = new Date(o.created_at).getTime();
      if (isNaN(created)) return false;
      const diffMins = Math.floor((nowMs - created) / 60000);
      return diffMins >= 15;
    });
  }, [filteredOrders, nowMs]);

  const readyOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === 'Ready' || o.status === 'Completed'),
    [filteredOrders]
  );

  const newOrders = useMemo(
    () =>
      filteredOrders.filter(
        (o) =>
          (o.status === 'Pending' || o.status === 'New Order' || !o.status) &&
          !delayedOrders.some((d) => d.id === o.id)
      ),
    [filteredOrders, delayedOrders]
  );

  const processOrders = useMemo(
    () =>
      filteredOrders.filter(
        (o) =>
          (o.status === 'Preparing' || o.status === 'In Kitchen') &&
          !delayedOrders.some((d) => d.id === o.id)
      ),
    [filteredOrders, delayedOrders]
  );

  const displayedOrders = useMemo(() => {
    if (statusFilter === 'new') return newOrders;
    if (statusFilter === 'process') return processOrders;
    if (statusFilter === 'delayed') return delayedOrders;
    if (statusFilter === 'ready') return readyOrders;
    return filteredOrders;
  }, [statusFilter, newOrders, processOrders, delayedOrders, readyOrders, filteredOrders]);

  const servedOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'Completed' ||
          o.status === 'Served' ||
          o.status === 'Delivered'
      ),
    [orders]
  );
  const servedCount = servedOrders.length;

  const uniquePrepDishesCount = useMemo(() => {
    const dishNames = new Set<string>();
    orders
      .filter((o) => o.status === 'Pending' || o.status === 'Preparing')
      .forEach((o) => {
        (o.order_items || []).forEach((item) => {
          dishNames.add(item.product?.name || item.product_name || `Dish #${item.product_id}`);
        });
      });
    return dishNames.size;
  }, [orders]);

  const isDark = theme === 'dark';

  return (
    <div
      suppressHydrationWarning
      className={`h-screen h-[100dvh] w-screen overflow-hidden font-sans select-none antialiased flex flex-col transition-colors duration-200 ${
        isDark ? 'bg-[#0b0f19] text-slate-100' : 'bg-[#f1f5f9] text-slate-900'
      }`}
    >
      {/* Admin Oversight Banner */}
      {kitchenWorkspace.isAdminView && (
        <AdminKitchenBanner
          chefName={kitchenWorkspace.targetChefName}
          onClose={kitchenWorkspace.closeAdminView}
        />
      )}
      {/* 1. Clean Top Navbar (NO POS/Orders/Kitchen navigation links) */}
      <header
        className={`shrink-0 flex items-center justify-between gap-4 px-6 py-2.5 border-b shadow-xs transition-colors duration-200 ${
          isDark
            ? 'bg-[#111726] border-slate-800/80 shadow-black/20'
            : 'bg-white border-slate-200 shadow-slate-200/40'
        }`}
      >
        {/* Left Side: Menu Drawer Button, Brand Badge & Live Status */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition border shadow-xs cursor-pointer active:scale-95 ${
              isDark
                ? 'bg-slate-800 text-slate-200 border-slate-700/60 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
            }`}
            title="Menu & Controls"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Restaurant Brand Badge */}
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-3 py-1.5 shadow-xs transition ${
              isDark
                ? 'bg-slate-800/80 border-slate-700/60'
                : 'bg-slate-100/90 border-slate-200'
            }`}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-xs overflow-hidden">
              {isMounted && brandLogo ? (
                <img src={brandLogo} alt="Logo" className="h-full w-full object-cover" />
              ) : (
                <ChefHat className="h-4 w-4" />
              )}
            </div>
            <span
              className={`text-xs font-black tracking-wide leading-tight flex items-center gap-1.5 ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {isMounted ? brandName : 'Kitchen Display'}
              <span className="text-[9px] font-bold text-orange-400 bg-orange-950/60 border border-orange-800/60 px-1 py-0.2 rounded">
                KDS
              </span>
            </span>
          </div>
        </div>

        {/* Right Side: Fullscreen, Dark/Light Mode & Clock Out / Logout */}
        <div className="flex items-center gap-2">
          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer active:scale-95 ${
              isDark
                ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300'
                : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700 shadow-xs'
            }`}
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {/* Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all shadow-xs border cursor-pointer active:scale-95 ${
              isDark
                ? 'bg-slate-800 text-amber-300 border-slate-700/80 hover:bg-slate-700 hover:text-amber-200'
                : 'bg-slate-100 text-indigo-600 border-slate-300/80 hover:bg-slate-200'
            }`}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400 stroke-[2.2]" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600 stroke-[2.2]" />
            )}
          </button>

          {/* Manager Profile Circle & Invisible Dropdown (Profile Settings & Logout) */}
          <KitchenProfileWidget
            isDark={isDark}
            onLogout={handleKitchenLogout}
            onOpenKdsSettings={() => setActiveView('settings')}
          />
        </div>
      </header>

      {/* Active Views Switching */}
      {activeView === 'kds' && (
        <>
          {/* 2. DreamsPOS Kitchen Header Strip (Title, Status Pills & Search Bar) */}
          <div
            className={`px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-200 ${
              isDark ? 'bg-[#0e1422] border-slate-800' : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            {/* Title & Refresh Button */}
            <div className="flex items-center gap-2.5">
              <h1
                className={`text-2xl font-bold tracking-tight ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Kitchen
              </h1>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  fetchKdsOrders();
                }}
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer active:scale-95 shadow-xs ${
                  isDark
                    ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
                title="Refresh Tickets"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-orange-500' : ''}`} />
              </button>
            </div>

            {/* DreamsPOS Status Pills */}
            <div className="flex items-center gap-3 flex-wrap justify-center">
              {/* Item 1: New Order */}
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'new' ? 'all' : 'new')}
                className={`inline-flex items-center justify-between rounded-full py-1.5 ps-2 pe-4 gap-3.5 border transition cursor-pointer shadow-xs active:scale-95 ${
                  statusFilter === 'new'
                    ? 'bg-white dark:bg-slate-900 border-[#344054] ring-2 ring-[#344054]/30'
                    : isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
                title="Filter by New Orders"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#344054] text-white shrink-0">
                    <Newspaper className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">New Order</span>
                </div>
                <span className="text-base font-semibold text-slate-900 dark:text-white font-mono">
                  {String(newOrders.length).padStart(2, '0')}
                </span>
              </button>

              {/* Item 2: In Kitchen */}
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'process' ? 'all' : 'process')}
                className={`inline-flex items-center justify-between rounded-full py-1.5 ps-2 pe-4 gap-3.5 border transition cursor-pointer shadow-xs active:scale-95 ${
                  statusFilter === 'process'
                    ? 'bg-white dark:bg-slate-900 border-[#FFA800] ring-2 ring-[#FFA800]/40'
                    : isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
                title="Filter by In Kitchen Orders"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFA800] text-white shrink-0">
                    <Package2 className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">In Kitchen</span>
                </div>
                <span className="text-base font-semibold text-slate-900 dark:text-white font-mono">
                  {String(processOrders.length).padStart(2, '0')}
                </span>
              </button>

              {/* Item 3: Delayed */}
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'delayed' ? 'all' : 'delayed')}
                className={`inline-flex items-center justify-between rounded-full py-1.5 ps-2 pe-4 gap-3.5 border transition cursor-pointer shadow-xs active:scale-95 ${
                  statusFilter === 'delayed'
                    ? 'bg-white dark:bg-slate-900 border-[#EA5455] ring-2 ring-[#EA5455]/40'
                    : 'bg-white dark:bg-slate-900 border-rose-300 dark:border-rose-900/60 text-slate-800 dark:text-slate-200 hover:bg-rose-50/30'
                }`}
                title="Filter by Delayed Orders"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EA5455] text-white shrink-0">
                    <ClockAlert className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Delayed</span>
                </div>
                <span className="text-base font-semibold text-slate-900 dark:text-white font-mono">
                  {String(delayedOrders.length).padStart(2, '0')}
                </span>
              </button>

              {/* Item 4: Completed */}
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'ready' ? 'all' : 'ready')}
                className={`inline-flex items-center justify-between rounded-full py-1.5 ps-2 pe-4 gap-3.5 border transition cursor-pointer shadow-xs active:scale-95 ${
                  statusFilter === 'ready'
                    ? 'bg-white dark:bg-slate-900 border-[#28C76F] ring-2 ring-[#28C76F]/40'
                    : isDark
                    ? 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
                title="Filter by Completed Orders"
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#28C76F] text-white shrink-0">
                    <CheckCheck className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Completed</span>
                </div>
                <span className="text-base font-semibold text-slate-900 dark:text-white font-mono">
                  {String(readyOrders.length).padStart(2, '0')}
                </span>
              </button>
            </div>

            {/* DreamsPOS Search Bar & Controls Strip */}
            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              {/* Station Filter Dropdown */}
              <div className="relative hidden md:block min-w-[130px]">
                <select
                  value={selectedStation}
                  onChange={(e) => setSelectedStation(e.target.value)}
                  className={`w-full rounded-lg border py-2 pl-3 pr-7 text-xs font-semibold shadow-xs focus:outline-none transition cursor-pointer appearance-none ${
                    isDark
                      ? 'border-slate-700 bg-slate-900 text-slate-200 focus:border-slate-500'
                      : 'border-slate-300 bg-white text-slate-800 focus:border-slate-400'
                  }`}
                  title="Filter by Kitchen Station"
                >
                  {stations.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[9px] text-slate-400">
                  ▼
                </div>
              </div>

              {/* Quick POS Test Order Button */}
              <button
                type="button"
                onClick={() => handleCreateTestCashierOrder(Math.random() > 0.5 ? 2 : 1)}
                className="flex items-center gap-1.5 py-2 px-2.5 rounded-lg border border-orange-500/40 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 dark:text-orange-400 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 shrink-0"
                title="Send a sample order from a cashier to test connectivity"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                <span className="hidden xl:inline">+ Cashier Order</span>
              </button>

              {/* DreamsPOS Search Bar */}
              <div className="relative w-44 sm:w-56">
                <input
                  type="text"
                  placeholder="Search table, order, cashier..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full rounded-lg border py-2 pl-3.5 pr-8 text-sm shadow-xs focus:outline-none transition ${
                    isDark
                      ? 'border-slate-700 bg-slate-900 text-white placeholder:text-slate-500 focus:border-slate-500'
                      : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-slate-400'
                  }`}
                />
                <Search
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* 3. DreamsPOS Order Cards Display Canvas (Unified 3-Column Responsive Grid) */}
          <main className={`flex-1 p-6 overflow-y-auto ${isDark ? 'bg-[#0b0f19]' : 'bg-[#F8F9FA]'}`}>
            <div className="max-w-[1720px] mx-auto">
              {displayedOrders.length === 0 ? (
                <div
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 text-center transition ${
                    isDark
                      ? 'border-slate-800 text-slate-500'
                      : 'border-slate-300 bg-white text-slate-400 shadow-xs'
                  }`}
                >
                  <Clock className="h-12 w-12 mb-3 stroke-1 opacity-60 text-slate-400" />
                  <h3 className={`text-base font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                    {statusFilter !== 'all' ? `No ${statusFilter.toUpperCase()} Orders Found` : 'No Kitchen Orders Placed Yet'}
                  </h3>
                  <p className="text-xs opacity-75 mt-1 max-w-[340px]">
                    Waiting for cashiers or waiters to place orders from POS terminals. Incoming tickets appear here in real time.
                  </p>
                  <div className="flex items-center gap-2 mt-4 flex-wrap justify-center">
                    {statusFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className="rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-4 py-2 text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition"
                      >
                        View All Tickets
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCreateTestCashierOrder(1)}
                      className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition"
                    >
                      Send Test Cashier Order
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-start">
                  {displayedOrders.map((order) => {
                    const isOrderDelayed = delayedOrders.some((d) => d.id === order.id);
                    const variant: 'new' | 'process' | 'ready' =
                      order.status === 'Ready' || order.status === 'Completed' || order.status === 'Served'
                        ? 'ready'
                        : isOrderDelayed
                        ? 'process'
                        : order.status === 'Preparing' || order.status === 'In Kitchen'
                        ? 'process'
                        : 'new';

                    return (
                      <ProfessionalOrderCard
                        key={order.id}
                        order={order}
                        variant={variant}
                        isDelayed={isOrderDelayed}
                        isDark={isDark}
                        isUpdating={!!updatingIds[order.id]}
                        completedItems={completedItems}
                        onToggleItem={toggleItemDone}
                        isMounted={isMounted}
                        nowMs={nowMs}
                        timerElapsed={cardTimers[order.id]?.elapsed || 0}
                        timerRunning={!!cardTimers[order.id]?.isRunning}
                        onToggleTimer={() => toggleCardTimer(order)}
                        onStart={() => handleStartCooking(order)}
                        onPause={() => toggleCardTimer(order)}
                        onFinish={() => handleUpdateStatus(order.id, 'Ready')}
                        onServed={() => handleUpdateStatus(order.id, 'Served')}
                        onPrint={() => handlePrintKot(order)}
                        onViewDetails={() => setActiveDetailOrder(order)}
                        ridersMap={ridersMap}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </main>
        </>
      )}

      {/* Finished Orders Page (The finished order only shows here!) */}
      {activeView === 'finished' && (
        <FinishedOrdersView
          orders={orders}
          isDark={isDark}
          onRecallOrder={(id) => handleUpdateStatus(id, 'Ready')}
          onBackToKds={() => setActiveView('kds')}
          isUpdatingMap={updatingIds}
        />
      )}

      {/* Live Prep Summary Page */}
      {activeView === 'prep-summary' && (
        <PrepSummaryView
          orders={orders}
          isDark={isDark}
          onBackToKds={() => setActiveView('kds')}
        />
      )}

      {/* Station Routing Page */}
      {activeView === 'stations' && (
        <StationRoutingView
          orders={orders}
          isDark={isDark}
          onBackToKds={() => setActiveView('kds')}
        />
      )}

      {/* Kitchen Performance & Analytics Page */}
      {activeView === 'analytics' && (
        <KitchenAnalyticsView
          orders={orders}
          isDark={isDark}
          onBackToKds={() => setActiveView('kds')}
        />
      )}

      {/* KDS Settings & Audio Preferences Page */}
      {activeView === 'settings' && (
        <KdsSettingsView
          isDark={isDark}
          toggleTheme={toggleTheme}
          soundEnabled={soundEnabled}
          toggleSound={() => setSoundEnabled(!soundEnabled)}
          onTestSound={playKitchenChime}
          isFullscreen={isFullscreen}
          toggleFullscreen={toggleFullscreen}
          onBackToKds={() => setActiveView('kds')}
          onRefresh={fetchKdsOrders}
        />
      )}

      {/* Sidebar Drawer Navigation */}
      <KitchenSidebar
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        activeView={activeView}
        onSelectView={(v) => setActiveView(v)}
        activeCount={newOrders.length + processOrders.length + readyOrders.length}
        servedCount={servedCount}
        prepItemsCount={uniquePrepDishesCount}
        isDark={isDark}
        toggleTheme={toggleTheme}
        soundEnabled={soundEnabled}
        toggleSound={() => setSoundEnabled(!soundEnabled)}
        onRefresh={fetchKdsOrders}
        isLoading={isLoading}
        onLogout={handleKitchenLogout}
        brandName={brandName}
        brandLogo={brandLogo}
        parentAppName={parentAppName}
      />

      {/* Order Details Modal (DreamsPOS High-End Dialog) */}
      {activeDetailOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className={`relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden border ${
              isDark
                ? 'bg-[#0e1422] border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Modal Header */}
            <div
              className={`flex items-center justify-between px-6 py-4 border-b ${
                isDark ? 'border-slate-800/80 bg-slate-900/60' : 'border-slate-100 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white shadow-xs">
                  <HandPlatter className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <span>Ticket #{activeDetailOrder.order_number || activeDetailOrder.id}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase ${
                        activeDetailOrder.status === 'Ready' || activeDetailOrder.status === 'Completed'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : activeDetailOrder.status === 'Preparing' || activeDetailOrder.status === 'In Kitchen'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                      }`}
                    >
                      {activeDetailOrder.status || 'Pending'}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Token: <strong className="text-orange-400 font-mono text-sm">{String((activeDetailOrder as any).token_no || activeDetailOrder.id % 100 || '01').padStart(2, '0')}</strong> •{' '}
                    {new Date(activeDetailOrder.created_at).toLocaleString('en-US', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDetailOrder(null)}
                className={`p-2 rounded-xl transition cursor-pointer active:scale-95 ${
                  isDark
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                }`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body Info Cards */}
            <div className="flex-1 p-6 space-y-4 overflow-y-auto">
              {/* Meta Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div
                  className={`p-3 rounded-xl border ${
                    isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Cashier / Staff</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <User className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span className="text-xs font-bold truncate">
                      {activeDetailOrder.cashier_name || (activeDetailOrder.cashier_id ? `Cashier #${activeDetailOrder.cashier_id}` : 'POS Terminal')}
                    </span>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Table & Channel</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <TableSvgIcon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="text-xs font-bold truncate">
                      {activeDetailOrder.table_number || 'Dine In'}
                    </span>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Customer / Guest</span>
                  <span className="text-xs font-bold truncate block mt-1">
                    {activeDetailOrder.customer_name || 'Walk-in Guest'}
                  </span>
                </div>
              </div>

              {/* Order Notes Callout */}
              {activeDetailOrder.notes && (
                <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-bold">Kitchen Instructions:</strong>
                    <span>{activeDetailOrder.notes}</span>
                  </div>
                </div>
              )}

              {/* Dish Items Checklist */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Kitchen Prep Checklist ({(activeDetailOrder.order_items || []).length} Items)
                </h4>
                <div
                  className={`rounded-xl border divide-y ${
                    isDark
                      ? 'border-slate-800 bg-slate-900/40 divide-slate-800'
                      : 'border-slate-200 bg-slate-50/50 divide-slate-200'
                  }`}
                >
                  {(activeDetailOrder.order_items || []).map((item, idx) => {
                    const itemKey = `${activeDetailOrder.id}-${item.id || idx}`;
                    const isDone = !!completedItems[itemKey];
                    const prodName = item.product?.name || item.product_name || `Dish #${item.product_id}`;
                    const station = item.product?.category?.station || item.product?.category?.name || 'Kitchen';

                    return (
                      <div
                        key={item.id || idx}
                        onClick={() => toggleItemDone(itemKey)}
                        className={`flex items-center justify-between p-3 cursor-pointer select-none transition ${
                          isDone
                            ? 'opacity-40 bg-emerald-500/5 line-through'
                            : 'hover:bg-orange-500/5'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() => {}}
                            className="rounded h-4 w-4 text-orange-600 focus:ring-0 cursor-pointer"
                          />
                          <div>
                            <p className="text-sm font-bold leading-tight">{prodName}</p>
                            <span className="text-[10px] text-slate-400 font-medium">
                              Station: <span className="text-orange-400">{station}</span>
                              {item.notes && ` • Note: ${item.notes}`}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-bold text-orange-500 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">
                          ×{item.quantity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div
              className={`flex items-center justify-between px-6 py-4 border-t gap-3 ${
                isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-100 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => handlePrintKot(activeDetailOrder)}
                className="flex items-center gap-1.5 py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-bold transition cursor-pointer active:scale-95"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Thermal KOT</span>
              </button>

              <div className="flex items-center gap-2">
                {activeDetailOrder.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleStartCooking(activeDetailOrder);
                      setActiveDetailOrder(null);
                    }}
                    className="py-2 px-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
                  >
                    Start Cooking
                  </button>
                )}
                {activeDetailOrder.status === 'Preparing' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleUpdateStatus(activeDetailOrder.id, 'Ready');
                      setActiveDetailOrder(null);
                    }}
                    className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
                  >
                    Mark Ready at Pass
                  </button>
                )}
                {activeDetailOrder.status === 'Ready' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleUpdateStatus(activeDetailOrder.id, 'Served');
                      setActiveDetailOrder((prev) => prev ? { ...prev, status: 'Served' } : null);
                    }}
                    className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs cursor-pointer active:scale-95"
                  >
                    Mark Served
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveDetailOrder(null)}
                  className="py-2 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold transition cursor-pointer active:scale-95"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Thermal Print Area (Printed via @media print) */}
      {activePrintOrder && (
        <div id="kitchen-print-area" className="hidden print:block font-mono text-black">
          <div className="text-center border-b-2 border-black pb-2 mb-2">
            <h1 className="text-lg font-black uppercase tracking-wider">{brandName || 'KITCHEN DISPLAY'}</h1>
            <p className="text-xs font-bold mt-0.5">*** KITCHEN ORDER TICKET (KOT) ***</p>
          </div>

          <div className="text-xs space-y-1 border-b border-black pb-2 mb-2">
            <div className="flex justify-between font-bold">
              <span>TOKEN: #{String((activePrintOrder as any).token_no || activePrintOrder.id % 100 || '01').padStart(2, '0')}</span>
              <span>ORD: {activePrintOrder.order_number || activePrintOrder.id}</span>
            </div>
            <div className="flex justify-between">
              <span>TABLE: <strong>{activePrintOrder.table_number || 'DINE IN'}</strong></span>
              <span>CASHIER: <strong>{activePrintOrder.cashier_name || `Cashier #${activePrintOrder.cashier_id || 1}`}</strong></span>
            </div>
            <div className="flex justify-between">
              <span>GUEST: {activePrintOrder.customer_name || 'Walk-in'}</span>
              <span>{new Date(activePrintOrder.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>

          <div className="border-b-2 border-black pb-2 mb-2">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black">
                  <th className="py-1 w-8">QTY</th>
                  <th className="py-1">ITEM DESCRIPTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/40">
                {(activePrintOrder.order_items || []).map((it, idx) => (
                  <tr key={idx} className="py-1">
                    <td className="py-1 font-bold text-sm align-top">×{it.quantity}</td>
                    <td className="py-1">
                      <div className="font-bold">{it.product?.name || it.product_name || `Dish #${it.product_id}`}</div>
                      <div className="text-[10px] text-gray-700">Station: {it.product?.category?.station || 'Kitchen'}</div>
                      {it.notes && <div className="text-[10px] font-bold mt-0.5">Note: {it.notes}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activePrintOrder.notes && (
            <div className="border-b border-black pb-2 mb-2 text-xs">
              <strong>SPECIAL INSTRUCTIONS:</strong>
              <p className="font-bold mt-0.5">{activePrintOrder.notes}</p>
            </div>
          )}

          <div className="text-center pt-2 text-[11px] font-bold">
            *** END OF KOT ***
          </div>
        </div>
      )}

      {/* Cooking Completed Popup Modal (Matches Provided Image Exactly) */}
      {cookingCompletedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setCookingCompletedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-[340px] sm:max-w-[350px] rounded-[28px] shadow-2xl p-7 sm:p-8 flex flex-col items-center text-center border animate-in zoom-in-95 duration-200 ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-white border-slate-100 text-slate-900'
            }`}
          >
            {/* Soft Green Circular Badge with Shield & Checkmark */}
            <div className="w-24 h-24 rounded-full bg-[#EBF9F1] dark:bg-emerald-950/50 flex items-center justify-center mb-6 shrink-0">
              <div className="relative flex items-center justify-center">
                {/* Secondary Offset Shield Shadow */}
                <svg
                  className="w-12 h-14 text-[#00A343] opacity-40 absolute translate-x-1.5 translate-y-0.5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                </svg>
                {/* Foreground Vivid Emerald Shield */}
                <svg
                  className="w-12 h-14 text-[#28C76F] relative drop-shadow-sm"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                  {/* Crisp White Checkmark */}
                  <path
                    d="M8.5 11.5L11 14L16 9"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Title */}
            <h3 className="text-[22px] sm:text-2xl font-black text-[#101828] dark:text-white tracking-tight leading-snug mb-2.5">
              Cooking Completed
            </h3>

            {/* Description with Bold Order Number */}
            <p className="text-sm sm:text-[15px] font-normal text-slate-500 dark:text-slate-400 leading-relaxed max-w-[270px] mb-7">
              Order{' '}
              <strong className="font-bold text-slate-900 dark:text-white">
                #{((cookingCompletedOrder.order_number || String(cookingCompletedOrder.id)).replace(/^#/, ''))}
              </strong>{' '}
              has been completed &amp; ready in kitchen to serve
            </p>

            {/* Full-Width Blue Close Button */}
            <button
              type="button"
              onClick={() => setCookingCompletedOrder(null)}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-[#0066FF] hover:bg-[#0052cc] active:scale-[0.98] transition-all shadow-md shadow-blue-500/25 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Cooking Started Popup Modal (Matches Provided Image Exactly) */}
      {cookingStartedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setCookingStartedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-[340px] sm:max-w-[350px] rounded-[28px] shadow-2xl p-7 sm:p-8 flex flex-col items-center text-center border animate-in zoom-in-95 duration-200 ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-white border-slate-100 text-slate-900'
            }`}
          >
            {/* Soft Warm Peach/Orange Circular Badge */}
            <div className="w-24 h-24 rounded-full bg-[#FFF5ED] dark:bg-amber-950/50 flex items-center justify-center mb-6 shrink-0">
              <div className="relative flex items-center justify-center">
                {/* Secondary Offset Background Squircle */}
                <div className="w-12 h-12 rounded-[18px] bg-[#FFA800]/40 absolute translate-x-1.5 translate-y-1 rotate-6" />

                {/* Foreground Vivid Warm Orange Squircle */}
                <div className="w-12 h-12 rounded-[18px] bg-gradient-to-br from-[#FFA800] via-[#FF8A00] to-[#F76808] relative flex items-center justify-center shadow-md">
                  {/* Crisp White Clock Icon matching image */}
                  <svg
                    className="w-6 h-6 text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="8.5"
                      stroke="white"
                      strokeWidth="2"
                      opacity="0.35"
                    />
                    <path
                      d="M12 7V12H16"
                      stroke="white"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Title */}
            <h3 className="text-[22px] sm:text-2xl font-black text-[#101828] dark:text-white tracking-tight leading-snug mb-2.5">
              Cooking Started
            </h3>

            {/* Description matching user image */}
            <p className="text-sm sm:text-[15px] font-normal text-slate-500 dark:text-slate-400 leading-relaxed max-w-[270px] mb-7">
              {getOrderDishTitle(cookingStartedOrder)} Cooking has begun in the kitchen.
            </p>

            {/* Full-Width Blue Close Button */}
            <button
              type="button"
              onClick={() => setCookingStartedOrder(null)}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-[#0066FF] hover:bg-[#0052cc] active:scale-[0.98] transition-all shadow-md shadow-blue-500/25 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

/**
 * High-End DreamsPOS Order Ticket Card
 */
interface ProfessionalOrderCardProps {
  order: KdsOrder;
  variant: 'new' | 'process' | 'ready';
  isDelayed?: boolean;
  isDark: boolean;
  isUpdating: boolean;
  completedItems: Record<string, boolean>;
  onToggleItem: (key: string) => void;
  isMounted: boolean;
  nowMs: number;
  timerElapsed?: number;
  timerRunning?: boolean;
  onToggleTimer?: () => void;
  onStart?: () => void;
  onPause?: () => void;
  onFinish?: () => void;
  onPrint?: () => void;
  onServed?: () => void;
  onViewDetails?: () => void;
  ridersMap?: Record<string, { duty_status: string; name: string }>;
}

function ProfessionalOrderCard({
  order,
  variant,
  isDelayed: propIsDelayed,
  isDark,
  isUpdating,
  completedItems,
  onToggleItem,
  isMounted,
  nowMs,
  timerElapsed = 0,
  timerRunning = false,
  onToggleTimer,
  onStart,
  onPause,
  onFinish,
  onPrint,
  onServed,
  onViewDetails,
  ridersMap,
}: ProfessionalOrderCardProps) {
  // Check if ticket is delayed (> 15 mins and not completed or explicitly delayed)
  const isDelayed = useMemo(() => {
    if (propIsDelayed !== undefined) return propIsDelayed;
    if ((order as any).delayed_text) return true;
    if (order.status === 'Ready' || order.status === 'Completed' || order.status === 'Served') return false;
    if (order.status === 'Delayed') return true;
    if (!isMounted || !nowMs || !order.created_at) return false;
    const created = new Date(order.created_at).getTime();
    if (isNaN(created)) return false;
    return Math.floor((nowMs - created) / 60000) >= 15;
  }, [propIsDelayed, order.status, order.created_at, isMounted, nowMs, (order as any).delayed_text]);

  // Formatted date & time: e.g. "15 Nov 2026, 06:00 PM" (DreamsPOS Style)
  const formattedDateTime = useMemo(() => {
    if ((order as any).formatted_time) return (order as any).formatted_time;
    if (!isMounted || !order.created_at) return '15 Nov 2026, 06:00 PM';
    try {
      const d = new Date(order.created_at);
      const datePart = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      return `${datePart}, ${timePart}`;
    } catch {
      return '15 Nov 2026, 06:00 PM';
    }
  }, [order, isMounted]);

  // 2-Digit Token Number
  const tokenNo = useMemo(() => {
    if ((order as any).token_no) return String((order as any).token_no).padStart(2, '0');
    if (order.id) {
      const mod = order.id % 100;
      return String(mod === 0 ? 1 : mod).padStart(2, '0');
    }
    return '01';
  }, [order]);

  // Order Type (Dine In vs Take Away vs Delivery)
  const orderType = useMemo(() => {
    const tbl = (order.table_number || '').toLowerCase();
    if (tbl.includes('takeaway') || tbl.includes('take away') || tbl.includes('to go')) {
      return 'Take Away';
    }
    if (tbl.includes('delivery')) {
      return 'Delivery';
    }
    return 'Dine In';
  }, [order.table_number]);

  // Delivery order detector & rider lookup
  const isDeliveryOrder = useMemo(() => {
    const tbl = (order.table_number || '').toLowerCase();
    return (
      tbl.includes('delivery') ||
      (order as any).order_type === 'DELIVERY' ||
      Boolean(order.delivery_address)
    );
  }, [order.table_number, (order as any).order_type, order.delivery_address]);

  const isClaimPool = useMemo(() => {
    return (
      (order.status || '').toUpperCase() === 'OPEN_FOR_CLAIM' ||
      ((order as any).delivery_status || '').toUpperCase() === 'OPEN_FOR_CLAIM' ||
      ((order.notes || '').includes('Unassigned (Open Pool)') && (order.status || '').toUpperCase() !== 'COMPLETED')
    );
  }, [order.status, (order as any).delivery_status, order.notes]);

  const assignedRider = useMemo(() => {
    if (isClaimPool) return null;
    const rId = (order as any).rider_id;
    if (rId && ridersMap?.[rId]) return ridersMap[rId];
    const match = (order.notes || '').match(/Rider:\s*([^.•\n]+)/);
    if (match?.[1] && !match[1].toLowerCase().includes('unassigned')) {
      return { name: match[1].trim(), duty_status: 'IDLE_WAITING' };
    }
    return ridersMap?.['rider-4'] || null;
  }, [isClaimPool, (order as any).rider_id, ridersMap, order.notes]);

  // Customer Display Name (e.g. "Jennifer Brooks", "Elijah Thompson", or "Table X")
  const customerDisplayName = useMemo(() => {
    if (order.customer_name && order.customer_name.trim()) return order.customer_name;
    if (order.table_number && !order.table_number.toLowerCase().includes('takeaway')) {
      return `Table ${order.table_number.replace(/^Table\s*/i, '')}`;
    }
    return 'Walk in Customer';
  }, [order.customer_name, order.table_number]);

  // Display Order Number without leading hash if present
  const displayOrderNum = useMemo(() => {
    return (order.order_number || String(order.id)).replace(/^#/, '');
  }, [order.order_number, order.id]);

  // Cashier Display Name
  const cashierDisplayName = useMemo(() => {
    if (order.cashier_name) return order.cashier_name;
    if (order.cashier_id) return `Cashier #${order.cashier_id}`;
    if ((order as any).cashier) return (order as any).cashier.name || `Cashier #${(order as any).cashier.id}`;
    return null;
  }, [order.cashier_name, order.cashier_id, (order as any).cashier]);

  // Header background color palette (Matches DreamsPOS Reference)
  const headerBgClass = useMemo(() => {
    if (isDelayed || (order as any).delayed_text) return 'bg-[#EA5455] text-white'; // Delayed (Vivid Red)
    if (variant === 'ready' || order.status === 'Ready' || order.status === 'Completed') {
      return 'bg-[#28C76F] text-white'; // Completed (Vivid Green)
    }
    if (variant === 'process' || order.status === 'Preparing' || order.status === 'In Kitchen') {
      return 'bg-[#FFA800] text-white'; // In Kitchen (Vivid Amber/Orange)
    }
    return 'bg-[#344054] text-white'; // New Order (Dark Slate Charcoal)
  }, [isDelayed, variant, order.status, (order as any).delayed_text]);

  // Progress Bar & Duration estimation
  const targetMinutes = (order as any).target_time || 20;
  const targetMinutesStr = `${targetMinutes}:00`;

  const elapsedMins = useMemo(() => {
    if (!isMounted || !nowMs || !order.created_at) return 0;
    const created = new Date(order.created_at).getTime();
    if (isNaN(created)) return 0;
    return Math.max(0, Math.floor((nowMs - created) / 60000));
  }, [isMounted, nowMs, order.created_at]);

  const progressPercent = useMemo(() => {
    if ((order as any).progress_percent !== undefined) {
      return (order as any).progress_percent;
    }
    return Math.min(100, Math.max(10, Math.round((elapsedMins / targetMinutes) * 100)));
  }, [elapsedMins, targetMinutes, (order as any).progress_percent]);

  const items = order.order_items || [];

  return (
    <div
      className={`flex flex-col rounded-2xl bg-white dark:bg-slate-900 shadow-xs overflow-hidden transition-all duration-200 hover:shadow-md border ${
        isDark ? 'border-slate-800' : 'border-slate-200'
      }`}
    >
      {/* 1. DreamsPOS Solid Card Header with Cloche Avatar */}
      <div className={`p-3.5 ${headerBgClass} rounded-t-2xl`}>
        <div className="flex items-center justify-between gap-2">
          {/* Avatar + Customer Name + Dining Mode */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-slate-800 shadow-xs">
              <HandPlatter className="h-5 w-5 text-slate-800" />
            </div>
            <div className="min-w-0">
              <h4 className="text-[15px] font-bold text-white leading-tight truncate">
                {customerDisplayName}
              </h4>
              <p className="text-xs font-normal text-white/90 leading-tight mt-0.5">
                {orderType}
              </p>
            </div>
          </div>

          {/* White Order Number Badge */}
          <span className="shrink-0 rounded-md bg-white px-2.5 py-1 text-xs font-bold font-mono text-slate-900 shadow-xs">
            #{displayOrderNum}
          </span>
        </div>
      </div>

      {/* 2. Token No, Cashier & Timestamp Subheader Strip */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-slate-700 dark:text-slate-300 font-normal">
            Token: <span className="font-bold text-slate-900 dark:text-white font-mono text-sm">{tokenNo}</span>
          </span>
          {cashierDisplayName && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20"
              title={`Order placed by ${cashierDisplayName}`}
            >
              <User className="w-3 h-3 text-orange-500" />
              <span className="truncate max-w-[110px]">{cashierDisplayName}</span>
            </span>
          )}
        </div>
        <span className="text-slate-600 dark:text-slate-400 font-normal shrink-0">
          {formattedDateTime}
        </span>
      </div>

      {/* 2b. Delivery Rider Counter vs En Route Status Strip */}
      {isDeliveryOrder && (
        <div className="flex items-center justify-between px-4 py-2 bg-slate-50/90 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 text-xs transition-colors">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium truncate mr-2">
            <Bike className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-500">Courier:</span>
            <span className="font-bold text-[11px] text-slate-800 dark:text-white truncate">
              {isClaimPool ? 'Searching for Rider...' : (assignedRider?.name || 'Farhan Akhtar')}
            </span>
          </div>

          {isClaimPool ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold text-[11px] shadow-2xs shrink-0 animate-pulse">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
              Delivery: Searching for Rider...
            </span>
          ) : (
            <>
              {/* When Order is READY, display required Rider at Counter vs En Route badges */}
              {variant === 'ready' || order.status === 'Ready' || order.status === 'Completed' ? (
                assignedRider?.duty_status === 'BUSY_ON_TRIP' ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold text-[11px] shadow-2xs shrink-0 animate-in fade-in">
                    <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                    Rider En Route to Store
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] shadow-2xs shrink-0 animate-in fade-in">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Rider at Counter
                  </span>
                )
              ) : (
                <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                  {assignedRider?.duty_status === 'IDLE_WAITING' ? 'Waiting in Store' : 'Active on Runs'}
                </span>
              )}
            </>
          )}
        </div>
      )}

      {/* 3. Itemized Food Order List with Dietary Dots & Dashed Borders */}
      <div className="flex-1 p-4 space-y-3 bg-white dark:bg-slate-900">
        {items.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-2">No dish items listed</p>
        ) : (
          items.map((item, idx) => {
            const itemKey = `${order.id}-${item.id || idx}`;
            const isDone = !!completedItems[itemKey];
            const prodName = item.product?.name || item.product_name || `Dish Item #${item.product_id}`;
            const notes = item.notes || '';

            return (
              <div
                key={item.id || idx}
                className="border-b border-dashed border-slate-200 dark:border-slate-800 pb-3 last:border-b-0 last:pb-0"
              >
                <div
                  onClick={() => onToggleItem(itemKey)}
                  className={`flex items-start justify-between gap-2 cursor-pointer select-none transition ${
                    isDone ? 'opacity-40 line-through' : 'hover:text-amber-600'
                  }`}
                >
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <FoodDietaryDot isVeg={(item as any).is_veg} name={prodName} notes={notes} />
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-tight">
                      {prodName}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300 shrink-0 font-mono">
                    ×{item.quantity}
                  </span>
                </div>

                {/* Item-level Notes */}
                {notes && (
                  <div className="bg-slate-100 dark:bg-slate-800/80 rounded py-1 px-2.5 mt-1.5 flex items-center gap-1.5 text-xs text-slate-800 dark:text-slate-200 font-medium">
                    <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span>Notes : {notes}</span>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Order-level Special Instructions / Notes */}
        {order.notes && (
          <div className="bg-slate-100 dark:bg-slate-800/80 rounded py-1.5 px-2.5 mt-2 flex items-center gap-1.5 text-xs text-slate-800 dark:text-slate-200 font-medium border border-slate-200/60 dark:border-slate-700/60">
            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Notes : {order.notes}</span>
          </div>
        )}

        {/* Delayed Callout Banner */}
        {((order as any).delayed_text || (isDelayed && !(order as any).served_text)) && (
          <p className="text-center text-[#EA5455] text-xs font-medium my-2.5 flex items-center justify-center gap-1.5">
            <ClockAlert className="h-3.5 w-3.5 text-[#EA5455]" />
            <span>{(order as any).delayed_text || 'Delayed By 5 Mins'}</span>
          </p>
        )}

        {/* Served Callout Banner */}
        {(order as any).served_text && (
          <p className="text-center text-[#EA5455] text-xs font-medium my-2.5 flex items-center justify-center gap-1.5">
            <ClockAlert className="h-3.5 w-3.5 text-[#EA5455]" />
            <span>{(order as any).served_text}</span>
          </p>
        )}
      </div>

      {/* 4. Prep Progress Bar & Target Timer */}
      <div className="px-4 pb-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900">
        <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300 bg-[#28C76F]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="mb-0 text-xs font-normal text-slate-700 dark:text-slate-300 flex items-center gap-1 shrink-0 font-mono">
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <span>{targetMinutesStr}</span>
        </p>
      </div>

      {/* 5. DreamsPOS Card Action Buttons */}
      <div className="p-4 pt-0 bg-white dark:bg-slate-900 flex items-center gap-2 border-0">
        {variant === 'ready' ? (
          <>
            {/* Mark Served */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={onServed}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-emerald-500/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
              title="Mark as Served to Guest"
            >
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Mark Served</span>
            </button>

            {/* Print KOT */}
            <button
              type="button"
              onClick={onPrint}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-normal transition shadow-xs cursor-pointer active:scale-95"
              title="Print Kitchen Ticket"
            >
              <Printer className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
              <span className="hidden sm:inline">KOT</span>
            </button>

            {/* Details */}
            <button
              type="button"
              onClick={onViewDetails}
              className="flex items-center justify-center py-2 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs transition shadow-xs cursor-pointer active:scale-95"
              title="View Ticket Details"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          </>
        ) : variant === 'new' ? (
          <>
            {/* Accept / Start Cooking */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={onStart}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-orange-500/40 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
              title="Accept & Start Cooking"
            >
              <Flame className="w-3.5 h-3.5 fill-current" />
              <span>Start Cooking</span>
            </button>

            {/* Print KOT */}
            <button
              type="button"
              onClick={onPrint}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-normal transition shadow-xs cursor-pointer active:scale-95"
              title="Print Kitchen Ticket"
            >
              <Printer className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
              <span className="hidden sm:inline">KOT</span>
            </button>

            {/* Details */}
            <button
              type="button"
              onClick={onViewDetails}
              className="flex items-center justify-center py-2 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs transition shadow-xs cursor-pointer active:scale-95"
              title="View Ticket Details"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <>
            {/* Timer Button */}
            <button
              type="button"
              onClick={onToggleTimer}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-normal transition shadow-xs cursor-pointer active:scale-95 ${
                timerRunning
                  ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
              }`}
              title={timerRunning ? 'Pause Cook Timer' : 'Start Cook Timer'}
            >
              {timerRunning ? (
                <Pause className="w-3.5 h-3.5 text-amber-600 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
              )}
              <span>{timerRunning ? 'Pause' : 'Play'}</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">{formatSecondsToTimer(timerElapsed)}</span>
            </button>

            {/* Mark Done Button */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={onFinish}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-emerald-500/30 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-emerald-600 dark:text-emerald-400 text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
              title="Mark Ready for Cashier / Waiter pickup"
            >
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Mark Ready</span>
            </button>

            {/* Print KOT */}
            <button
              type="button"
              onClick={onPrint}
              className="flex items-center justify-center py-2 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-normal transition shadow-xs cursor-pointer active:scale-95"
              title="Print Kitchen Ticket"
            >
              <Printer className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
            </button>

            {/* Details */}
            <button
              type="button"
              onClick={onViewDetails}
              className="flex items-center justify-center py-2 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs transition shadow-xs cursor-pointer active:scale-95"
              title="View Ticket Details"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>

    </div>
  );
}
