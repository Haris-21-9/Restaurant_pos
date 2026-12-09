'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { mutate } from 'swr';
import { Lock, ShieldAlert, Loader2, ArrowRight } from 'lucide-react';
import { FALLBACK_EMPLOYEES } from '@/lib/fetcher';

interface DecodedTokenPayload {
  sub?: string;
  id?: string | number;
  name?: string;
  email?: string;
  role?: string;
  admin?: boolean;
  exp?: number;
  iat?: number;
  [key: string]: any;
}

function getLoginGatewayUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_LOGIN_URL || process.env.NEXT_PUBLIC_LOGIN_GATEWAY_URL;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app')) {
    if (envUrl && !envUrl.includes('localhost')) return envUrl;
    return 'https://restaurant-login.vercel.app';
  }
  return envUrl || 'http://localhost:3005';
}

/**
 * Safely decodes a standard base64url-encoded JWT token without external dependencies.
 */
function decodeJwt(token: string): DecodedTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const pathname = usePathname();
  const isPublicRoute = pathname === '/login' || pathname?.startsWith('/login');

  const [authStatus, setAuthStatus] = useState<'checking' | 'authorized' | 'unauthorized' | 'forbidden'>('checking');
  const [forbiddenReason, setForbiddenReason] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPublicRoute) return;

    // 1. Capture token from URL query string if passed from Login SSO gateway
    const urlParams = new URLSearchParams(window.location.search);
    const queryToken = urlParams.get('auth_token') || urlParams.get('token');
    if (queryToken) {
      localStorage.setItem('auth_token', queryToken);
      localStorage.setItem('token', queryToken);
      // Clean query parameters from URL without reloading
      const cleanUrl = window.location.pathname + (window.location.hash || '');
      window.history.replaceState({}, document.title, cleanUrl);
    }

    // 2. Retrieve token from localStorage
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token');

    // 3. If token does NOT exist, immediately redirect to Login Gateway
    if (!token) {
      setAuthStatus('unauthorized');
      const loginUrl = getLoginGatewayUrl();
      window.location.href = `${loginUrl}?redirect=${encodeURIComponent(window.location.origin)}`;
      return;
    }

    // 4. Decode token and verify validity
    const payload = decodeJwt(token);
    if (!payload) {
      console.warn('[Security Guard] Malformed JWT token detected. Revoking and redirecting.');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      setAuthStatus('unauthorized');
      window.location.href = getLoginGatewayUrl();
      return;
    }

    // 5. Expiration check (if exp claim present)
    if (payload.exp && typeof payload.exp === 'number') {
      const isExpired = payload.exp * 1000 < Date.now();
      if (isExpired) {
        console.warn('[Security Guard] JWT token expired. Redirecting to Login Gateway.');
        localStorage.removeItem('auth_token');
        localStorage.removeItem('token');
        setAuthStatus('unauthorized');
        window.location.href = getLoginGatewayUrl();
        return;
      }
    }

    // 6. Role-Based Access Control: verify cashier or admin role
    const rawRole = String(payload.role || (payload.admin ? 'admin' : '')).toLowerCase().trim();
    const isAuthorizedRole =
      payload.admin === true ||
      rawRole === 'cashier' ||
      rawRole === 'admin' ||
      rawRole.includes('cashier') ||
      rawRole.includes('admin') ||
      rawRole === 'manager';

    if (!isAuthorizedRole) {
      console.warn(`[Security Guard] Access denied. Account role "${payload.role || 'user'}" is unauthorized for POS.`);
      setForbiddenReason(
        `Your authenticated role ("${payload.role || 'staff'}") is not authorized to operate the POS cashier terminal. Only users with Cashier or Admin privileges are permitted.`
      );
      setAuthStatus('forbidden');
      return;
    }

    // 7. Sync cashier identity into localStorage for UI headers and profile
    const cashierEmail = payload.email || localStorage.getItem('pos_current_email') || '';
    let cashierName = payload.name || payload.username;
    if (!cashierName && cashierEmail) {
      const prefix = cashierEmail.split('@')[0];
      cashierName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
    if (!cashierName) cashierName = 'Cashier';

    const cashierRole = payload.role || (payload.admin ? 'admin' : 'cashier');

    // Match with known employees roster for deterministic identification
    const knownEmp = FALLBACK_EMPLOYEES.find((e) => {
      if (cashierEmail && e.email && e.email.toLowerCase() === cashierEmail.toLowerCase()) return true;
      if (cashierName && cashierName.toLowerCase() !== 'cashier' && e.name && e.name.toLowerCase() === cashierName.toLowerCase()) return true;
      return false;
    });

    const resolvedId = String(payload.sub ?? payload.id ?? (knownEmp ? knownEmp.id : (cashierEmail ? cashierEmail.split('@')[0] : '1')));
    const resolvedName = cashierName || knownEmp?.name || 'Cashier';
    const resolvedRole = cashierRole || knownEmp?.role || 'cashier';

    const previousCashierName = localStorage.getItem('pos_active_cashier_name');
    const previousCashierId = localStorage.getItem('pos_active_cashier_id') || localStorage.getItem('pos_cart_cashier_id');
    const previousCashierEmail = localStorage.getItem('pos_current_email');
    const isNewCashier = Boolean(
      (previousCashierId && previousCashierId !== resolvedId) ||
      (!previousCashierId && previousCashierName && previousCashierName !== resolvedName) ||
      (!previousCashierId && previousCashierEmail && cashierEmail && previousCashierEmail !== cashierEmail)
    );

    // Unconditionally eliminate legacy un-isolated mock order storage
    localStorage.removeItem('pos_cashier_order_history');

    if (isNewCashier) {
      // Whenever a new cashier logs in, reset the local cart state & SWR cache to present an empty slate
      console.log(`[Security Guard] New cashier detected (${previousCashierId || previousCashierName} -> ${resolvedId}). Resetting cart and SWR cache.`);
      localStorage.removeItem('pos_cart');
      localStorage.removeItem('pos_cart_state');
      localStorage.removeItem('pos_held_orders');
      localStorage.setItem('pos_cart_cashier_id', resolvedId);
      mutate(
        (key) => typeof key === 'string' && !key.includes('product') && !key.includes('categor'),
        undefined,
        { revalidate: false }
      );
      mutate('/orders');
      mutate('/api/orders');
      mutate('/products');
      mutate('/categories');
    }

    localStorage.setItem('pos_active_cashier_name', resolvedName);
    localStorage.setItem('pos_active_cashier_id', resolvedId);
    localStorage.setItem('pos_current_cashier', resolvedName);
    localStorage.setItem('pos_current_role', resolvedRole);
    if (cashierEmail) {
      localStorage.setItem('pos_current_email', cashierEmail);
    }
    localStorage.setItem('pos_current_cashier_id', resolvedId);

    // Notify CartContext and profile components in real time
    window.dispatchEvent(
      new CustomEvent('pos:cashier-session-sync', {
        detail: {
          name: resolvedName,
          role: resolvedRole,
          email: cashierEmail,
          id: resolvedId,
          isNewCashier,
        },
      })
    );

    setAuthStatus('authorized');
  }, [isPublicRoute]);

  // Public routes (such as /login) are immediately rendered without restriction
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // While checking, render children directly without any intrusive or branded splash screens
  if (authStatus === 'checking') {
    return <>{children}</>;
  }

  // Redirecting unauthorized users directly
  if (authStatus === 'unauthorized') {
    return null;
  }

  // Forbidden: valid token, but insufficient privileges (neither cashier nor admin)
  if (authStatus === 'forbidden') {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#0f172a] text-white p-4">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-rose-500/20 bg-slate-900/80 p-8 text-center max-w-md shadow-2xl backdrop-blur-md">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white">Access Denied (403)</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {forbiddenReason || 'Your user account does not have permission to access the POS Cashier Terminal.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 w-full mt-2">
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('auth_token');
                localStorage.removeItem('token');
                window.location.href = getLoginGatewayUrl();
              }}
              className="flex-1 rounded-xl bg-rose-600 px-4 py-3 text-xs font-bold text-white hover:bg-rose-500 transition shadow-lg shadow-rose-600/20"
            >
              Sign In with Another Account
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.href = getLoginGatewayUrl();
              }}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-bold text-slate-300 hover:bg-slate-700 transition"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authorized: render the POS application
  return <>{children}</>;
}

export default AuthGuard;

