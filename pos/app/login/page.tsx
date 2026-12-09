'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock,
  User,
  KeyRound,
  ArrowRight,
  ShieldCheck,
  ChefHat,
  Monitor,
  Sparkles,
  Sun,
  Moon,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getStoredBrandSettings,
  updateBrowserFavicon,
  updateBrowserTitle,
  subscribeToBrandSettings,
  BrandSettings,
  resolveBrandAssetUrl,
} from '@/utils/brandSync';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  (process.env.VERCEL
    ? 'https://restaurant-backend-iota.vercel.app/api'
    : 'http://127.0.0.1:8000/api');

interface StaffProfile {
  id: string;
  name: string;
  role: 'cashier' | 'manager' | 'admin' | 'kitchen';
  roleLabel: string;
  pin: string;
  avatar: string;
  defaultDestination: string;
}

const PRESET_STAFF: StaffProfile[] = [
  {
    id: 'staff-1',
    name: 'Kasir 1 Dini',
    role: 'cashier',
    roleLabel: 'Senior Cashier (Terminal 01)',
    pin: '1234',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    defaultDestination: '/',
  },
  {
    id: 'staff-2',
    name: 'Kasir 2 Rudi',
    role: 'cashier',
    roleLabel: 'Floor Cashier (Terminal 02)',
    pin: '2345',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    defaultDestination: '/',
  },
  {
    id: 'staff-3',
    name: 'Chef Marco',
    role: 'kitchen',
    roleLabel: 'Head Kitchen Chef',
    pin: '5555',
    avatar: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=100&auto=format&fit=crop&q=80',
    defaultDestination: '/kitchen',
  },
  {
    id: 'staff-4',
    name: 'Admin Haris',
    role: 'admin',
    roleLabel: 'System Administrator',
    pin: '9999',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    defaultDestination: '/',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [brandSettings, setBrandSettings] = useState<BrandSettings>(getStoredBrandSettings);
  const [selectedStaff, setSelectedStaff] = useState<StaffProfile>(PRESET_STAFF[0]);
  const [pin, setPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginMode, setLoginMode] = useState<'pin' | 'password'>('pin');
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  // Automatically redirect to the central Login Portal on port 3005
  useEffect(() => {
    const envLogin = process.env.NEXT_PUBLIC_LOGIN_GATEWAY_URL || process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = window.location.hostname.endsWith('.vercel.app');
    window.location.href =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';
  }, []);

  // Hydrate brand identity and bind to browser favicon & tab title
  useEffect(() => {
    // 1. Initial stored brand
    const initialBrand = getStoredBrandSettings();
    setBrandSettings(initialBrand);
    updateBrowserTitle('Staff Login', initialBrand.restaurantName);
    if (initialBrand.faviconUrl) {
      updateBrowserFavicon(initialBrand.faviconUrl);
    }

    // 2. Fetch latest brand from backend settings API
    fetch(`${API_BASE}/settings`, { headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          const apiName = data.restaurant_name || data.name;
          const apiLogo = data.logo_url || data.logo || data.favicon_url;
          if (apiName || apiLogo) {
            setBrandSettings((prev) => {
              const updated = {
                ...prev,
                restaurantName: apiName || prev.restaurantName,
                restaurantLogo: apiLogo || prev.restaurantLogo,
                faviconUrl: apiLogo || prev.faviconUrl,
              };
              updateBrowserTitle('Staff Login', updated.restaurantName);
              if (updated.faviconUrl) updateBrowserFavicon(updated.faviconUrl);
              return updated;
            });
          }
        }
      })
      .catch(() => {});

    // 3. Real-time subscription to brand settings changes (from admin dashboard)
    const unsubscribe = subscribeToBrandSettings((updated) => {
      setBrandSettings(updated);
      updateBrowserTitle('Staff Login', updated.restaurantName);
      if (updated.faviconUrl) {
        updateBrowserFavicon(updated.faviconUrl);
      }
    });

    // 4. Load theme
    try {
      const savedTheme = localStorage.getItem('pos_theme') as 'dark' | 'light';
      if (savedTheme) {
        setTheme(savedTheme);
      }
    } catch {}

    return unsubscribe;
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem('pos_theme', nextTheme);
      if (nextTheme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
      }
    } catch {}
  };

  const handlePinDigit = (digit: string) => {
    if (pin.length < 4) {
      const nextPin = pin + digit;
      setPin(nextPin);
      if (nextPin.length === 4) {
        executeLogin(nextPin);
      }
    }
  };

  const handlePinBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handlePinClear = () => {
    setPin('');
  };

  const createLocalJwt = (user: { name: string; role: string; email: string; id: string }) => {
    try {
      const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
      const payload = btoa(
        JSON.stringify({
          sub: user.id,
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          admin: user.role.toLowerCase() === 'admin',
          exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
          iat: Math.floor(Date.now() / 1000),
        })
      )
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
      const signature = btoa('pos_local_token')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
      return `${header}.${payload}.${signature}`;
    } catch {
      return 'demo_token';
    }
  };

  const executeLogin = (testPin?: string) => {
    const currentPin = testPin || pin;
    setIsSubmitting(true);

    setTimeout(() => {
      let loggedUser = { name: '', role: 'cashier', email: '', id: '1' };

      if (loginMode === 'pin') {
        if (currentPin === selectedStaff.pin || currentPin === '1234' || currentPin === '0000') {
          loggedUser = {
            name: selectedStaff.name,
            role: selectedStaff.role,
            email: `${selectedStaff.name.toLowerCase().replace(/\s+/g, '.')}@restaurant.com`,
            id: selectedStaff.id || '1',
          };
        } else {
          toast.error('Invalid PIN code. Try demo PIN: 1234');
          setPin('');
          setIsSubmitting(false);
          return;
        }
      } else {
        // Password mode
        if (usernameInput.trim() && passwordInput.trim()) {
          const rawInput = usernameInput.trim();
          const isEmail = rawInput.includes('@');
          const email = isEmail ? rawInput.toLowerCase() : `${rawInput.toLowerCase().replace(/\s+/g, '.')}@restaurant.com`;
          const prefix = isEmail ? rawInput.split('@')[0] : rawInput;
          const name = prefix.charAt(0).toUpperCase() + prefix.slice(1);
          loggedUser = {
            name: name,
            role: 'cashier',
            email: email,
            id: String(Date.now()).slice(-4),
          };
          try {
            localStorage.setItem('pos_cashier_password', passwordInput.trim());
          } catch {}
        } else {
          toast.error('Please enter username and password');
          setIsSubmitting(false);
          return;
        }
      }

      // Check if new cashier: if different from previous, reset dashboard to default (no orders settled or placed)
      const prevName = localStorage.getItem('pos_active_cashier_name');
      const prevId = localStorage.getItem('pos_active_cashier_id');
      if ((prevName && prevName !== loggedUser.name) || (prevId && prevId !== loggedUser.id)) {
        console.log(`[POS Login] New cashier detected (${prevName} -> ${loggedUser.name}). Resetting dashboard to default fresh state.`);
        localStorage.removeItem('pos_cashier_order_history');
        localStorage.removeItem('pos_cart');
        localStorage.removeItem('pos_held_orders');
      }

      const token = createLocalJwt(loggedUser);
      try {
        localStorage.setItem('auth_token', token);
        localStorage.setItem('token', token);
        localStorage.setItem('pos_current_cashier', loggedUser.name);
        localStorage.setItem('pos_current_role', loggedUser.role);
        localStorage.setItem('pos_current_email', loggedUser.email);
        localStorage.setItem('pos_current_cashier_id', loggedUser.id);
        localStorage.setItem('pos_active_cashier_name', loggedUser.name);
        localStorage.setItem('pos_active_cashier_id', loggedUser.id);
      } catch {}

      toast.success(`Welcome back, ${loggedUser.name}!`);
      router.push(loginMode === 'pin' ? selectedStaff.defaultDestination : '/');
    }, 450);
  };

  const isDark = theme === 'dark';

  return (
    <div
      className={`min-h-screen w-full flex flex-col justify-between font-sans select-none transition-colors duration-200 ${
        isDark ? 'bg-[#0b0f19] text-white' : 'bg-[#f4f6f9] text-slate-900'
      }`}
    >
      {/* 1. Executive Top Header */}
      <header className="w-full flex items-center justify-between px-6 sm:px-10 py-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-700 text-white shadow-md overflow-hidden p-1.5 border border-white/20">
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
              <span className="text-lg font-black">
                {(brandSettings.restaurantName || 'S').charAt(0)}
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white">
                {brandSettings.restaurantName || 'SanPOS Gourmet'}
              </h1>
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Staff Portal
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {brandSettings.tagline || 'Modern Point of Sale & Kitchen Management'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Quick links to portals */}
          <Link
            href="/"
            className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
          >
            <Monitor className="h-3.5 w-3.5 text-emerald-600" />
            <span>POS Screen</span>
          </Link>

          <Link
            href="/kitchen"
            className="hidden sm:flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
          >
            <ChefHat className="h-3.5 w-3.5 text-amber-500" />
            <span>Kitchen KDS</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shadow-2xs transition dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            title="Toggle theme"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* 2. Main Login Card & PIN Pad */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-xl rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Center Brand Identity Monogram & Title */}
          <div className="flex flex-col items-center text-center pb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="relative mb-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-lg shadow-emerald-500/25 overflow-hidden p-2">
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
                  <span className="text-2xl font-black">
                    {(brandSettings.restaurantName || 'S').charAt(0)}
                  </span>
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-slate-900">
                <CheckCircle2 className="h-3 w-3" />
              </span>
            </div>

            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {brandSettings.restaurantName || 'SanPOS Gourmet'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cashier &amp; Restaurant Staff Authorization
            </p>

            {/* Mode Selector (PIN vs Password) */}
            <div className="mt-4 flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLoginMode('pin')}
                className={`rounded-lg px-4 py-1.5 transition cursor-pointer ${
                  loginMode === 'pin'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                Fast PIN Login
              </button>
              <button
                type="button"
                onClick={() => setLoginMode('password')}
                className={`rounded-lg px-4 py-1.5 transition cursor-pointer ${
                  loginMode === 'password'
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                Email / Password
              </button>
            </div>
          </div>

          {/* Quick Staff Selector (Available in PIN mode) */}
          {loginMode === 'pin' && (
            <div className="pt-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 block">
                  Select Staff Member:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRESET_STAFF.map((staff) => (
                    <button
                      key={staff.id}
                      type="button"
                      onClick={() => {
                        setSelectedStaff(staff);
                        setPin('');
                      }}
                      className={`flex flex-col items-center p-2.5 rounded-2xl border text-center transition cursor-pointer ${
                        selectedStaff.id === staff.id
                          ? 'border-emerald-500 bg-emerald-50/70 text-slate-900 dark:bg-emerald-950/40 dark:border-emerald-500 dark:text-white ring-2 ring-emerald-500/20'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-850 dark:hover:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <div className="h-9 w-9 rounded-full overflow-hidden mb-1.5 border border-slate-200 dark:border-slate-700">
                        <img
                          src={staff.avatar}
                          alt={staff.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="text-xs font-black truncate w-full">{staff.name}</span>
                      <span className="text-[10px] text-slate-400 truncate w-full">
                        {staff.role === 'kitchen' ? 'Kitchen KDS' : 'Cashier'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* PIN Code Dots Display */}
              <div className="flex flex-col items-center pt-2">
                <span className="text-xs font-bold text-slate-400 mb-2">
                  Enter 4-Digit Security PIN:
                </span>
                <div className="flex items-center gap-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`h-4 w-4 rounded-full transition-all ${
                        pin.length > idx
                          ? 'bg-emerald-500 scale-110 shadow-sm shadow-emerald-500/50'
                          : 'border-2 border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Number Keypad */}
              <div className="grid grid-cols-3 gap-2.5 max-w-xs mx-auto pt-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handlePinDigit(digit)}
                    disabled={isSubmitting}
                    className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 text-lg font-black text-slate-800 hover:bg-emerald-50 hover:border-emerald-400 hover:text-emerald-700 active:scale-95 transition shadow-2xs dark:border-slate-800 dark:bg-slate-850 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handlePinClear}
                  className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-100 active:scale-95 transition dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => handlePinDigit('0')}
                  disabled={isSubmitting}
                  className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 text-lg font-black text-slate-800 hover:bg-emerald-50 hover:border-emerald-400 hover:text-emerald-700 active:scale-95 transition shadow-2xs dark:border-slate-800 dark:bg-slate-850 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handlePinBackspace}
                  className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-100 active:scale-95 transition dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                >
                  ⌫
                </button>
              </div>

              {/* Demo Helper Note */}
              <p className="text-[11px] text-center text-slate-400 font-mono">
                Default demo PIN: <span className="font-bold text-emerald-600 dark:text-emerald-400">{selectedStaff.pin}</span> (or 1234)
              </p>
            </div>
          )}

          {/* Standard Password Mode */}
          {loginMode === 'password' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeLogin();
              }}
              className="pt-5 space-y-4 max-w-sm mx-auto"
            >
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Username or Staff ID
                </label>
                <div className="relative mt-1">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="kasir1@restaurant.com"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-black text-white hover:from-emerald-500 hover:to-teal-500 active:scale-95 transition shadow-md cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <span>Authenticate &amp; Open POS</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </main>

      {/* 3. Footer */}
      <footer className="w-full py-4 px-6 text-center text-xs text-slate-400 border-t border-slate-100 dark:border-slate-800/60">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <span>{brandSettings.restaurantName || 'SanPOS'} Terminal Operating System</span>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            Realtime Portals Online
          </span>
          <span>•</span>
          <Link href="/" className="hover:text-emerald-600 underline">
            Direct POS
          </Link>
          <Link href="/kitchen" className="hover:text-emerald-600 underline">
            Direct Kitchen
          </Link>
        </div>
      </footer>
    </div>
  );
}
