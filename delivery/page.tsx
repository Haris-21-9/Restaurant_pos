'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabase } from './lib/supabase';
import { DeliveryOrder, DeliveryStatus, StatusFilter, RiderPreferences } from './types';
import { RiderHeader } from './components/Header/RiderHeader';
import { OrderGrid } from './components/OrderGrid/OrderGrid';
import { EmptyState } from './components/EmptyState/EmptyState';
import { ClaimPoolBanner } from './components/ClaimPool/ClaimPoolBanner';
import './page.css';

// -----------------------------------------------------------------------------
// Audio Chime Synthesizer (Zero external dependencies)
// -----------------------------------------------------------------------------
const playDispatchNotificationChime = () => {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18); // A5

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.5);

    // Trigger haptic vibration if supported on mobile
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 150]);
    }
  } catch {
    // Ignore audio autoplay restrictions
  }
};

// -----------------------------------------------------------------------------
// Strict Rider Order Ownership Verification Helper
// Ensures an accepted/claimed order ONLY appears for the rider who claimed it
// -----------------------------------------------------------------------------
export const checkIsOrderForRider = (
  order: { rider_id?: string; rider_name?: string; notes?: string; customer?: { instructions?: string } },
  currentRiderId: string,
  currentRiderName: string,
  currentRiderCode: string
): boolean => {
  const cRiderId = String(currentRiderId || '').trim().toLowerCase();
  const cRiderCode = String(currentRiderCode || '').trim().toLowerCase();
  const cRiderName = String(currentRiderName || '').trim().toLowerCase();

  // If this terminal session has no identified rider credentials, do not claim ownership
  if (!cRiderId && !cRiderCode && !cRiderName) {
    return false;
  }

  const orderRiderId = String(order.rider_id || '').trim().toLowerCase();
  const orderRiderName = String(order.rider_name || '').trim().toLowerCase();
  const rawNotes = String(order.customer?.instructions || order.notes || '').toLowerCase();

  // 1. Explicit rider_id on order: Primary source of truth
  if (orderRiderId) {
    if (cRiderId && orderRiderId === cRiderId) return true;
    if (cRiderCode && orderRiderId === cRiderCode) return true;
    // Explicitly assigned to another rider ID -> strictly exclude!
    return false;
  }

  // 2. Explicit rider_name on order
  if (orderRiderName && cRiderName && cRiderName !== 'rider') {
    if (orderRiderName === cRiderName) return true;
    return false;
  }

  // 3. Exact rider ID / code tagged inside order notes
  if (cRiderId && rawNotes.includes(`(${cRiderId})`)) return true;
  if (cRiderCode && rawNotes.includes(`(${cRiderCode})`)) return true;

  // If notes mention another rider's parenthetical ID like "(rider-1)" or "(emp-rdr-002)":
  const notesRiderMatch = rawNotes.match(/\((rider-[^)]+|emp-[^)]+)\)/i);
  if (notesRiderMatch) {
    const taggedId = notesRiderMatch[1].toLowerCase();
    if (cRiderId && taggedId === cRiderId) return true;
    if (cRiderCode && taggedId === cRiderCode) return true;
    return false;
  }

  // 4. Distinct rider name match in notes (never match generic 'rider')
  if (cRiderName && cRiderName.length > 3 && cRiderName !== 'rider') {
    if (rawNotes.includes(cRiderName)) return true;
  }

  return false;
};

export default function DeliveryTerminalPage() {
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [riderName, setRiderName] = useState<string>('');
  const [riderPhone, setRiderPhone] = useState<string>('');
  const [riderId, setRiderId] = useState<string>('');
  const [riderCode, setRiderCode] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('delivery');
  const [isUnauthorized, setIsUnauthorized] = useState<boolean>(false);
  const [unauthorizedDetails, setUnauthorizedDetails] = useState<{ name: string; role: string }>({ name: '', role: '' });
  // Default to LIGHT MODE on first session as required
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeFilter, setActiveFilter] = useState<StatusFilter>('ALL');
  const [collapsedCardItems, setCollapsedCardItems] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [newDispatchAlert, setNewDispatchAlert] = useState<string | null>(null);
  const [deviceType, setDeviceType] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [userId, setUserId] = useState<string | null>(null);

  // Keep a ref to current rider identity so realtime callbacks never read stale data
  const riderRef = useRef({ id: riderId, name: riderName, code: riderCode });
  useEffect(() => {
    riderRef.current = { id: riderId, name: riderName, code: riderCode };
  }, [riderId, riderName, riderCode]);

  // Supabase instance memoized
  const supabase = useMemo(() => getSupabase(), []);

  // Personal delivery runs assigned strictly to this logged-in rider
  const personalOrders = useMemo(() => {
    return orders.filter((o) =>
      checkIsOrderForRider(o, riderId, riderName, riderCode)
    );
  }, [orders, riderId, riderName, riderCode]);

  // Active delivery orders (not delivered and not cancelled) for this personal rider
  const activeOrders = useMemo(() => {
    return personalOrders.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED');
  }, [personalOrders]);

  // ---------------------------------------------------------------------------
  // Cloud & LocalStorage Preferences Persistence Engine
  // ---------------------------------------------------------------------------
  const savePreferences = useCallback(
    async (updates: Partial<RiderPreferences>) => {
      // 1. Immediately persist to localStorage for instant non-flashing reloads
      if (updates.theme) {
        try {
          localStorage.setItem('delivery_theme', updates.theme);
          document.documentElement.setAttribute('data-theme', updates.theme);
        } catch {}
      }
      if (updates.last_active_tab) {
        try {
          localStorage.setItem('rider_last_active_tab', updates.last_active_tab);
        } catch {}
      }
      if (updates.collapsed_card_items !== undefined) {
        try {
          localStorage.setItem('rider_collapsed_items', String(updates.collapsed_card_items));
        } catch {}
      }

      // 2. Persist across cross-device sessions in Supabase PostgreSQL & Auth Metadata
      try {
        let targetUid = userId;
        if (!targetUid) {
          const { data } = await supabase.auth.getUser();
          targetUid = data?.user?.id || null;
          if (targetUid) setUserId(targetUid);
        }

        if (!targetUid) return;

        const syncPayload = {
          user_id: targetUid,
          theme: updates.theme || theme,
          last_active_tab: updates.last_active_tab || activeFilter,
          collapsed_card_items:
            updates.collapsed_card_items !== undefined ? updates.collapsed_card_items : collapsedCardItems,
          updated_at: new Date().toISOString(),
        };

        // Upsert into public.rider_preferences
        const { error } = await supabase
          .from('rider_preferences')
          .upsert(syncPayload, { onConflict: 'user_id' });

        // Fallback: also backup into user_metadata for cross-device resilience
        if (error) {
          await supabase.auth.updateUser({
            data: { rider_preferences: syncPayload },
          });
        }
      } catch (err) {
        console.warn('Preferences cloud sync handled gracefully:', err);
      }
    },
    [supabase, userId, theme, activeFilter, collapsedCardItems]
  );

  // Initialize and restore previous state on mount
  useEffect(() => {
    // 1. Instant local storage restoration
    try {
      const storedTheme = localStorage.getItem('delivery_theme');
      // If user previously chose dark, restore dark; otherwise default to LIGHT MODE
      const resolvedTheme: 'light' | 'dark' = storedTheme === 'dark' ? 'dark' : 'light';
      setTheme(resolvedTheme);
      document.documentElement.setAttribute('data-theme', resolvedTheme);

      const storedTab = localStorage.getItem('rider_last_active_tab') as StatusFilter | null;
      if (storedTab) {
        setActiveFilter(storedTab);
      }

      const storedCollapsed = localStorage.getItem('rider_collapsed_items');
      if (storedCollapsed !== null) {
        setCollapsedCardItems(storedCollapsed === 'true');
      }
    } catch {}

    // 2. Cross-device restoration from Supabase
    const restoreCloudPreferences = async () => {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        if (!user) return;
        setUserId(user.id);

        // Fetch from public.rider_preferences table
        const { data: prefRow, error } = await supabase
          .from('rider_preferences')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!error && prefRow) {
          // Restore cloud theme
          if (prefRow.theme === 'light' || prefRow.theme === 'dark') {
            setTheme(prefRow.theme);
            localStorage.setItem('delivery_theme', prefRow.theme);
            document.documentElement.setAttribute('data-theme', prefRow.theme);
          }
          // Restore cloud active filter tab
          if (prefRow.last_active_tab) {
            const normalizedTab =
              prefRow.last_active_tab === 'All Active' ? 'ALL' : (prefRow.last_active_tab as StatusFilter);
            setActiveFilter(normalizedTab);
            localStorage.setItem('rider_last_active_tab', normalizedTab);
          }
          // Restore card item collapse state
          if (typeof prefRow.collapsed_card_items === 'boolean') {
            setCollapsedCardItems(prefRow.collapsed_card_items);
            localStorage.setItem('rider_collapsed_items', String(prefRow.collapsed_card_items));
          }
        } else if (user.user_metadata?.rider_preferences) {
          // Restore from auth metadata backup
          const meta = user.user_metadata.rider_preferences;
          if (meta.theme) {
            setTheme(meta.theme);
            localStorage.setItem('delivery_theme', meta.theme);
            document.documentElement.setAttribute('data-theme', meta.theme);
          }
          if (meta.last_active_tab) {
            setActiveFilter(meta.last_active_tab);
            localStorage.setItem('rider_last_active_tab', meta.last_active_tab);
          }
          if (typeof meta.collapsed_card_items === 'boolean') {
            setCollapsedCardItems(meta.collapsed_card_items);
            localStorage.setItem('rider_collapsed_items', String(meta.collapsed_card_items));
          }
        }
      } catch (err) {
        console.warn('Initial preferences fetch notice:', err);
      }
    };

    restoreCloudPreferences();
  }, [supabase]);

  // Handle Dark / Light Theme Toggle
  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const nextTheme: 'light' | 'dark' = prev === 'dark' ? 'light' : 'dark';
      savePreferences({ theme: nextTheme });
      return nextTheme;
    });
  }, [savePreferences]);

  // Handle Filter Tab Change
  const handleFilterChange = useCallback(
    (newFilter: StatusFilter) => {
      setActiveFilter(newFilter);
      savePreferences({ last_active_tab: newFilter });
    },
    [savePreferences]
  );

  // Handle Order Card Items Collapsible Toggle
  const handleToggleCollapsedItems = useCallback(() => {
    setCollapsedCardItems((prev) => {
      const nextVal = !prev;
      savePreferences({ collapsed_card_items: nextVal });
      return nextVal;
    });
  }, [savePreferences]);

  // Detect responsive device type
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setDeviceType('mobile');
      } else if (width >= 768 && width < 1024) {
        setDeviceType('tablet');
      } else {
        setDeviceType('desktop');
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Resilient rider profile sync guard (prevents repeated 404 in console if table is not yet migrated in Supabase)
  const riderProfilesAvailableRef = useRef<boolean | null>(null);

  const syncRiderProfile = useCallback(
    async (payload: Record<string, any>) => {
      if (riderProfilesAvailableRef.current === false) return;
      try {
        const { error } = await supabase
          .from('rider_profiles')
          .upsert(payload, { onConflict: 'rider_id' });

        if (error) {
          // If table does not exist on remote Supabase instance, disable remote calls gracefully
          if (
            error.code === '42P01' ||
            error.code === 'PGRST204' ||
            error.code === 'PGRST200' ||
            error.message?.includes('does not exist') ||
            error.message?.includes('not found')
          ) {
            riderProfilesAvailableRef.current = false;
          }
        } else {
          riderProfilesAvailableRef.current = true;
        }
      } catch {
        riderProfilesAvailableRef.current = false;
      }
    },
    [supabase]
  );

  // Capture incoming authentication credentials from URL & enforce Rider-only access
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const incomingToken = params.get('token') || params.get('auth_token');
    const incomingName = params.get('rider_name') || params.get('user_name') || params.get('name');
    const incomingId = params.get('rider_id') || params.get('user_id') || params.get('id');
    const incomingPhone = params.get('rider_phone') || params.get('phone');
    const incomingCode = params.get('employee_code') || params.get('code');
    const incomingRole = params.get('role') || params.get('user_role');

    if (incomingToken) {
      localStorage.setItem('token', incomingToken);
      localStorage.setItem('auth_token', incomingToken);
      document.cookie = `auth_token=${encodeURIComponent(incomingToken)}; path=/; max-age=86400; SameSite=Lax`;
    }

    if (incomingName) {
      setRiderName(incomingName);
      localStorage.setItem('rider_name', incomingName);
    }
    if (incomingId) {
      setRiderId(incomingId);
      localStorage.setItem('rider_id', incomingId);
    }
    if (incomingPhone) {
      setRiderPhone(incomingPhone);
      localStorage.setItem('rider_phone', incomingPhone);
    }
    if (incomingCode) {
      setRiderCode(incomingCode);
      localStorage.setItem('rider_code', incomingCode);
    }
    if (incomingRole) {
      setUserRole(incomingRole);
      localStorage.setItem('user_role', incomingRole);
    }

    // Active auth token check
    const activeToken =
      incomingToken ||
      localStorage.getItem('token') ||
      localStorage.getItem('auth_token') ||
      document.cookie
        .split('; ')
        .find((row) => row.startsWith('auth_token='))
        ?.split('=')[1];

        const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    const loginUrl =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';

    // 1. If not authenticated, redirect directly to Login Portal
    if (!activeToken) {
      window.location.href = `${loginUrl}?redirect=${encodeURIComponent(window.location.origin)}`;
      return;
    }

    // 2. Extract and verify user identity from token & session
    let tokenRole = incomingRole || localStorage.getItem('user_role') || '';
    let tokenName = incomingName || localStorage.getItem('rider_name') || '';
    let tokenId = incomingId || localStorage.getItem('rider_id') || '';
    let tokenCode = incomingCode || localStorage.getItem('rider_code') || '';
    let tokenPhone = incomingPhone || localStorage.getItem('rider_phone') || '';

    try {
      if (activeToken.includes('.')) {
        const parts = activeToken.split('.');
        if (parts.length >= 2) {
          const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
          if (payload.role) tokenRole = payload.role;
          if (payload.original_role) tokenRole = payload.original_role;
          if (payload.name && !incomingName) tokenName = payload.name;
          if ((payload.id || payload.sub) && !incomingId) tokenId = String(payload.id || payload.sub);
          if (payload.employee_code && !incomingCode) tokenCode = payload.employee_code;
          if (payload.phone && !incomingPhone) tokenPhone = payload.phone;
        }
      }
    } catch {}

    const lowerRole = tokenRole.toLowerCase();
    const isRiderRole =
      lowerRole.includes('delivery') ||
      lowerRole.includes('rider') ||
      lowerRole.includes('driver') ||
      lowerRole.includes('courier') ||
      tokenCode.toLowerCase().includes('rdr');

    // ONLY RIDERS CAN ACCESS TO ITS PERSONAL RIDER TERMINAL
    if (tokenRole && !isRiderRole) {
      setIsUnauthorized(true);
      setUnauthorizedDetails({
        name: tokenName || 'Staff Member',
        role: tokenRole || 'Non-Rider Staff',
      });
      return;
    }

    if (tokenName) setRiderName(tokenName);
    if (tokenId) setRiderId(tokenId);
    if (tokenCode) setRiderCode(tokenCode);
    if (tokenPhone) setRiderPhone(tokenPhone);

    // Save consolidated user_session
    try {
      localStorage.setItem(
        'user_session',
        JSON.stringify({
          id: tokenId,
          rider_id: tokenId,
          name: tokenName,
          phone: tokenPhone,
          employee_code: tokenCode,
          role: 'delivery',
        })
      );
    } catch {}
  }, []);

  // Sync Online status with localStorage & Supabase rider_profiles
  useEffect(() => {
    const saved = localStorage.getItem('rider_is_online');
    if (saved !== null) {
      setIsOnline(saved === 'true');
    }
  }, []);

  const handleToggleOnline = useCallback(() => {
    setIsOnline((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('rider_is_online', String(next));
      } catch {}

      const dutyStatus = next
        ? activeOrders.length > 0
          ? 'BUSY_ON_TRIP'
          : 'IDLE_WAITING'
        : 'OFFLINE';

      syncRiderProfile({
        rider_id: riderId,
        name: riderName,
        is_online: next,
        duty_status: dutyStatus,
        active_orders_count: activeOrders.length,
        last_status_changed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      return next;
    });
  }, [activeOrders.length, riderId, riderName, syncRiderProfile]);

  // Sync duty status when active order count changes
  useEffect(() => {
    const duty = !isOnline
      ? 'OFFLINE'
      : activeOrders.length > 0
      ? 'BUSY_ON_TRIP'
      : 'IDLE_WAITING';

    syncRiderProfile({
      rider_id: riderId,
      name: riderName,
      is_online: isOnline,
      duty_status: duty,
      active_orders_count: activeOrders.length,
      updated_at: new Date().toISOString(),
    });
  }, [activeOrders.length, isOnline, riderId, riderName, syncRiderProfile]);

  const handleLogout = useCallback(() => {
    supabase.auth.signOut().catch(() => {});
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user_session');
      localStorage.removeItem('rider_name');
      localStorage.removeItem('rider_id');
      localStorage.removeItem('rider_phone');
      localStorage.removeItem('rider_code');
      localStorage.removeItem('user_role');
      document.cookie = 'auth_token=; path=/; max-age=0; SameSite=Lax';
      document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
          const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    const loginUrl =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';
      window.location.href = loginUrl;
    }
  }, [supabase]);

  // ---------------------------------------------------------------------------
  // Order Transformation Helper for public.orders schema
  // ---------------------------------------------------------------------------
  const transformOrderRow = useCallback((row: any): DeliveryOrder => {
    let parsedItems: any[] = [];
    if (Array.isArray(row.items)) {
      parsedItems = row.items.map((it: any, idx: number) => ({
        id: it.id || idx + 1,
        name: it.name || it.product_name || `Item #${idx + 1}`,
        quantity: Number(it.quantity || 1),
        unit_price: Number(it.unit_price || it.price || 0),
        notes: it.notes || undefined,
      }));
    } else if (typeof row.items === 'string') {
      try {
        const parsed = JSON.parse(row.items);
        if (Array.isArray(parsed)) {
          parsedItems = parsed.map((it: any, idx: number) => ({
            id: it.id || idx + 1,
            name: it.name || it.product_name || `Item #${idx + 1}`,
            quantity: Number(it.quantity || 1),
            unit_price: Number(it.unit_price || it.price || 0),
            notes: it.notes || undefined,
          }));
        }
      } catch {}
    } else if (row.order_items && Array.isArray(row.order_items)) {
      parsedItems = row.order_items.map((it: any, idx: number) => ({
        id: it.id || idx + 1,
        name: it.product?.name || it.name || `Item #${idx + 1}`,
        quantity: Number(it.quantity || 1),
        unit_price: Number(it.unit_price || 0),
        notes: it.notes || undefined,
      }));
    }

    if (parsedItems.length === 0 && row.total_amount) {
      parsedItems = [
        {
          id: 1,
          name: `Order #${row.order_number || row.id}`,
          quantity: 1,
          unit_price: Number(row.total_amount || row.grand_total || 0),
        },
      ];
    }

    // Determine delivery status from database fields
    let mappedStatus: DeliveryStatus = 'ASSIGNED';
    const statusField = (row.status || '').toUpperCase();
    const deliveryField = (row.delivery_status || '').toUpperCase();
    const kitchenField = (row.kitchen_status || '').toUpperCase();

    if (
      statusField === 'DELIVERED' ||
      statusField === 'COMPLETED' ||
      statusField === 'SERVED' ||
      deliveryField === 'DELIVERED' ||
      deliveryField === 'COMPLETED' ||
      kitchenField === 'COMPLETED' ||
      kitchenField === 'SERVED'
    ) {
      mappedStatus = 'DELIVERED';
    } else if (
      statusField === 'OUT_FOR_DELIVERY' ||
      statusField === 'EN_ROUTE' ||
      statusField === 'ON_ROUTE' ||
      deliveryField === 'OUT_FOR_DELIVERY'
    ) {
      mappedStatus = 'OUT_FOR_DELIVERY';
    } else if (
      statusField === 'PICKED_UP' ||
      deliveryField === 'PICKED_UP'
    ) {
      mappedStatus = 'PICKED_UP';
    } else if (
      statusField === 'CANCELLED' ||
      statusField === 'VOID' ||
      deliveryField === 'CANCELLED'
    ) {
      mappedStatus = 'CANCELLED';
    } else {
      mappedStatus = 'ASSIGNED';
    }

    const grandTotal = Number(row.total_amount || row.grand_total || 0);
    const deliveryFee = Number(row.delivery_fee || 0);
    const subtotal = Number(row.subtotal || grandTotal - deliveryFee);

    let parsedRiderId = row.rider_id ? String(row.rider_id).trim() : '';
    let parsedRiderName = row.rider_name || (row as any).rider || '';

    // If rider_id or rider_name is missing on row, extract from assignment notes if present
    if (!parsedRiderId || !parsedRiderName) {
      const notesStr = String(row.notes || '');
      const match = notesStr.match(/(?:Assigned to )?Rider:\s*([^(•\n]+?)\s*\(([^)]+)\)/i);
      if (match) {
        if (!parsedRiderName) parsedRiderName = match[1].trim();
        if (!parsedRiderId) parsedRiderId = match[2].trim();
      }
    }

    return {
      id: String(row.id),
      ticket_id: row.ticket_id || `#ORD-${row.order_number || row.id}`,
      order_number: String(row.order_number || row.id),
      rider_id: parsedRiderId,
      rider_name: parsedRiderName || undefined,
      customer: {
        name: row.customer_name || 'Customer',
        phone: row.customer_phone || '',
        address: row.delivery_address || '',
        instructions: row.notes || row.delivery_notes || undefined,
      },
      items: parsedItems,
      subtotal: subtotal > 0 ? subtotal : grandTotal,
      delivery_fee: deliveryFee,
      grand_total: grandTotal,
      payment_method: (row.payment_method || 'COD').toUpperCase(),
      payment_status: (row.payment_status || 'PENDING').toUpperCase(),
      status: mappedStatus,
      kitchen_status: row.kitchen_status || (kitchenField === 'READY' ? 'READY' : 'QUEUED'),
      order_type: (row.order_type || 'DELIVERY').toUpperCase(),
      created_at: row.created_at || new Date().toISOString(),
      assigned_at: row.created_at || new Date().toISOString(),
      picked_up_at: row.picked_up_at || undefined,
      delivered_at: row.delivered_at || undefined,
      estimated_minutes: Number(row.estimated_minutes || 20),
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Initial Fetch from public.orders (Safely handles schema variations)
  // ---------------------------------------------------------------------------
  const fetchLiveOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('id', { ascending: false })
        .limit(50);

      if (!error && data) {
        const deliveryRows = data.filter((row: any) => {
          const isDeliveryType = (row.order_type || '').toUpperCase() === 'DELIVERY';
          const isDeliveryTbl = (row.table_number || '').toLowerCase().includes('delivery');
          const hasAddress = Boolean(
            row.delivery_address && String(row.delivery_address).trim().length > 0
          );
          const isDelivery = isDeliveryType || isDeliveryTbl || hasAddress;
          // OPEN_FOR_CLAIM orders are displayed in ClaimPoolBanner until accepted
          return isDelivery && row.status !== 'OPEN_FOR_CLAIM';
        });

        const liveOrders = deliveryRows.map(transformOrderRow);
        setOrders(liveOrders);
      } else {
        setOrders([]);
      }
    } catch (err) {
      console.warn('Live orders fetch notice:', err);
    } finally {
      setIsLoading(false);
    }
  }, [supabase, transformOrderRow]);

  useEffect(() => {
    fetchLiveOrders();
  }, [fetchLiveOrders]);

  // ---------------------------------------------------------------------------
  // Supabase Realtime Subscription for public.orders
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const channel = supabase
      .channel('delivery-terminal-orders-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newRow = payload.new as any;
            const isDelivery =
              (newRow.order_type || '').toUpperCase() === 'DELIVERY' ||
              (newRow.table_number || '').toLowerCase().includes('delivery') ||
              (newRow.delivery_address && newRow.delivery_address.trim().length > 0);

            if (!isDelivery) return;

            // If order is open for claim, it's displayed in ClaimPoolBanner until accepted
            if (newRow.status === 'OPEN_FOR_CLAIM') return;

            const newOrder = transformOrderRow(newRow);
            setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);

            // Only alert & sound chime if the order is assigned strictly to this rider
            const isForMe = checkIsOrderForRider(
              newOrder,
              riderRef.current.id,
              riderRef.current.name,
              riderRef.current.code
            );

            if (isForMe) {
              if (newOrder.kitchen_status === 'READY') {
                setNewDispatchAlert(`Order ${newOrder.ticket_id} is READY for delivery pickup!`);
                playDispatchNotificationChime();
              } else {
                setNewDispatchAlert(`New delivery received! ${newOrder.ticket_id} for ${newOrder.customer.name}`);
                playDispatchNotificationChime();
              }
            }
          } else if (payload.eventType === 'UPDATE') {
            const updatedRow = payload.new as any;
            const isDelivery =
              (updatedRow.order_type || '').toUpperCase() === 'DELIVERY' ||
              (updatedRow.table_number || '').toLowerCase().includes('delivery') ||
              (updatedRow.delivery_address && updatedRow.delivery_address.trim().length > 0);

            if (!isDelivery) return;

            // If an order transitioned to OPEN_FOR_CLAIM, remove from active cards
            if (updatedRow.status === 'OPEN_FOR_CLAIM') {
              setOrders((prev) => prev.filter((o) => o.id !== String(updatedRow.id)));
              return;
            }

            const updatedOrder = transformOrderRow(updatedRow);

            const isForMe = checkIsOrderForRider(
              updatedOrder,
              riderRef.current.id,
              riderRef.current.name,
              riderRef.current.code
            );

            // If kitchen just bumped to READY, sound the chime ONLY for the assigned rider!
            if (
              isForMe &&
              (updatedRow.kitchen_status === 'READY' || updatedRow.status === 'Ready') &&
              updatedOrder.status === 'ASSIGNED'
            ) {
              setNewDispatchAlert(`Kitchen Ready: ${updatedOrder.ticket_id} is packaged & ready for pickup!`);
              playDispatchNotificationChime();
            }

            setOrders((prev) => {
              const exists = prev.some((o) => o.id === updatedOrder.id);
              if (exists) {
                return prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o));
              }
              return [updatedOrder, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as any;
            setOrders((prev) => prev.filter((order) => order.id !== String(oldRow.id)));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, transformOrderRow]);

  // ---------------------------------------------------------------------------
  // Status Progression Handler
  // ---------------------------------------------------------------------------
  const handleUpdateStatus = useCallback(
    async (orderId: string, nextStatus: DeliveryStatus) => {
      const timestamp = new Date().toISOString();

      // 1. Optimistic UI update
      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          const updated: DeliveryOrder = {
            ...order,
            status: nextStatus,
          };
          if (nextStatus === 'PICKED_UP') {
            updated.picked_up_at = timestamp;
          } else if (nextStatus === 'DELIVERED') {
            updated.delivered_at = timestamp;
            updated.payment_status = 'PAID';
          }
          return updated;
        })
      );

      // 2. If this is a local simulated order, state is updated optimistically without remote 404
      if (orderId.startsWith('del-')) {
        return;
      }

      // 3. Persist to Supabase Database on public.orders (using strictly existing schema columns)
      try {
        const numericId = Number(orderId);
        const targetId = !isNaN(numericId) && numericId > 0 ? numericId : orderId;

        const currentOrder = orders.find((o) => o.id === orderId);
        const currentNotes = currentOrder?.customer?.instructions || currentOrder?.notes || '';
        let statusNoteTag = '';
        if (nextStatus === 'PICKED_UP') {
          statusNoteTag = ` • [Bag Picked Up at ${new Date().toLocaleTimeString()}]`;
        } else if (nextStatus === 'DELIVERED') {
          statusNoteTag = ` • [Payment Received & Delivered at ${new Date().toLocaleTimeString()}]`;
        }

        const safeNotes =
          statusNoteTag && !currentNotes.includes(statusNoteTag.trim())
            ? (currentNotes ? `${currentNotes}${statusNoteTag}` : statusNoteTag.trim())
            : currentNotes;

        const { error } = await supabase
          .from('orders')
          .update({
            status: nextStatus === 'DELIVERED' ? 'Delivered' : nextStatus === 'PICKED_UP' ? 'Picked Up' : nextStatus,
            notes: safeNotes,
            updated_at: timestamp,
          })
          .eq('id', targetId);

        if (error) {
          console.warn('Realtime status update error:', error);
        }
      } catch (err) {
        console.warn('Realtime status update error:', err);
      }
    },
    [supabase, orders]
  );

  // ---------------------------------------------------------------------------
  // Rider Self-Cancellation / Release to Open Pool Handler
  // ---------------------------------------------------------------------------
  const handleCancelOrder = useCallback(
    async (orderId: string, reason: string, returnToPool: boolean) => {
      const timestamp = new Date().toISOString();
      const numericId = Number(orderId);
      const targetId = !isNaN(numericId) && numericId > 0 ? numericId : orderId;

      const currentOrder = orders.find((o) => o.id === orderId);
      const ticketOrNum = currentOrder?.ticket_id || `#${currentOrder?.order_number || orderId}`;
      const currentNotes = currentOrder?.customer?.instructions || currentOrder?.notes || '';

      if (returnToPool) {
        // 1. Optimistic UI update: Remove immediately from this rider's active runs
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        setNewDispatchAlert(`Order ${ticketOrNum} released back to open claim pool.`);

        // 2. Persist to Supabase Database (Release back to open claim pool)
        try {
          // Clean previous assignment from notes so other riders can claim it fresh
          const cleanedNotes = currentNotes
            .replace(/•?\s*Assigned to Rider:[^•\n]*/gi, '')
            .replace(/•?\s*Rider:[^•\n]*/gi, '')
            .trim();
          const releaseNote = `[Released to Open Pool by ${riderName || 'Rider'} (${riderId}) - ${reason}]`;
          const finalNotes = cleanedNotes ? `${cleanedNotes} • ${releaseNote}` : releaseNote;

          const { error } = await supabase
            .from('orders')
            .update({
              status: 'OPEN_FOR_CLAIM',
              notes: finalNotes,
              updated_at: timestamp,
            })
            .eq('id', targetId);

          if (error) {
            console.error('Error releasing order back to pool:', error);
          }

          // Decrement duty active orders count
          syncRiderProfile({
            rider_id: riderId,
            name: riderName,
            is_online: isOnline,
            active_orders_count: Math.max(0, activeOrders.length - 1),
            duty_status: activeOrders.length - 1 > 0 ? 'BUSY_ON_TRIP' : 'IDLE_WAITING',
            updated_at: timestamp,
          });
        } catch (err) {
          console.error('Error releasing order back to pool:', err);
        }
      } else {
        // 1. Optimistic UI update: Mark as CANCELLED
        setOrders((prev) =>
          prev.map((order) => {
            if (order.id !== orderId) return order;
            return {
              ...order,
              status: 'CANCELLED',
            };
          })
        );
        setNewDispatchAlert(`Order ${ticketOrNum} cancelled.`);

        // 2. Persist to Supabase Database (Mark order Cancelled)
        try {
          const cancelNote = `[Cancelled by Rider ${riderName || 'Rider'} (${riderId}) - ${reason}]`;
          const finalNotes = currentNotes ? `${currentNotes} • ${cancelNote}` : cancelNote;

          const { error } = await supabase
            .from('orders')
            .update({
              status: 'Cancelled',
              notes: finalNotes,
              updated_at: timestamp,
            })
            .eq('id', targetId);

          if (error) {
            console.error('Error cancelling order:', error);
          }

          // Decrement duty active orders count
          syncRiderProfile({
            rider_id: riderId,
            name: riderName,
            is_online: isOnline,
            active_orders_count: Math.max(0, activeOrders.length - 1),
            duty_status: activeOrders.length - 1 > 0 ? 'BUSY_ON_TRIP' : 'IDLE_WAITING',
            updated_at: timestamp,
          });
        } catch (err) {
          console.error('Error cancelling order:', err);
        }
      }
    },
    [supabase, orders, riderId, riderName, isOnline, activeOrders.length, syncRiderProfile]
  );

  // ---------------------------------------------------------------------------
  // Filtering & Computed Metrics
  // ---------------------------------------------------------------------------
  const filteredOrders = useMemo(() => {
    if (activeFilter === 'ALL') {
      return activeOrders;
    }
    if (activeFilter === 'COMPLETED') {
      return personalOrders.filter((o) => o.status === 'DELIVERED');
    }
    return activeOrders.filter((o) => o.status === activeFilter);
  }, [personalOrders, activeOrders, activeFilter]);

  // Desktop summary metrics
  const totalCODToCollect = useMemo(() => {
    return activeOrders
      .filter((o) => o.payment_method === 'COD' || o.payment_method === 'CASH')
      .reduce((acc, curr) => acc + curr.grand_total, 0);
  }, [activeOrders]);

  const completedTodayCount = useMemo(() => {
    return personalOrders.filter((o) => o.status === 'DELIVERED').length;
  }, [personalOrders]);

  // If a non-rider account attempts to access this terminal:
  if (isUnauthorized) {
        const envLogin = process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    const loginUrl =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';
    return (
      <div className="delivery-terminal-page" data-theme={theme} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '24px' }}>
        <div style={{
          background: 'var(--bg-surface, #ffffff)',
          border: '1px solid var(--border-subtle, #e2e8f0)',
          borderRadius: '16px',
          padding: '40px 32px',
          maxWidth: '480px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 20px 45px rgba(0,0,0,0.12)'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'rgba(239, 68, 68, 0.12)',
            color: '#ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px auto'
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0 0 10px 0', color: 'var(--text-primary, #0f172a)' }}>
            Rider Access Restricted
          </h2>
          <p style={{ fontSize: '0.925rem', color: 'var(--text-secondary, #64748b)', margin: '0 0 24px 0', lineHeight: 1.55 }}>
            This terminal is strictly reserved for registered courier & fleet riders. Account <strong>{unauthorizedDetails.name || 'Staff'}</strong> ({unauthorizedDetails.role || 'Staff'}) does not have active rider dispatch privileges.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  localStorage.removeItem('token');
                  localStorage.removeItem('auth_token');
                  localStorage.removeItem('user_session');
                  document.cookie = 'auth_token=; path=/; max-age=0; SameSite=Lax';
                  window.location.href = loginUrl;
                }
              }}
              style={{
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                padding: '12px 22px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              Sign In as Rider
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.href = process.env.NEXT_PUBLIC_POS_URL || 'http://localhost:3000';
              }}
              style={{
                background: 'var(--bg-elevated, #f1f5f9)',
                color: 'var(--text-primary, #0f172a)',
                border: '1px solid var(--border-subtle, #cbd5e1)',
                padding: '12px 20px',
                borderRadius: '10px',
                fontWeight: 600,
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              Go to POS
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="delivery-terminal-page" data-theme={theme} suppressHydrationWarning>
      {/* Universal Sticky Header with Preserved Theme Toggle & Profile Circle */}
      <RiderHeader
        activeCount={activeOrders.length}
        onLogout={handleLogout}
        activeFilter={activeFilter}
        onFilterChange={handleFilterChange}
        riderName={riderName}
        riderPhone={riderPhone}
        riderCode={riderCode}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        collapsedCardItems={collapsedCardItems}
        onToggleCollapsedItems={handleToggleCollapsedItems}
        isOnline={isOnline}
        onToggleOnline={handleToggleOnline}
      />

      {/* Mobile-Only Filter Strip */}
      <nav className="mobile-filter-strip" aria-label="Mobile status filter tabs">
        <button
          type="button"
          className={`mobile-filter-chip ${activeFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => handleFilterChange('ALL')}
        >
          Active ({activeOrders.length})
        </button>
        <button
          type="button"
          className={`mobile-filter-chip ${activeFilter === 'ASSIGNED' ? 'active' : ''}`}
          onClick={() => handleFilterChange('ASSIGNED')}
        >
          Assigned
        </button>
        <button
          type="button"
          className={`mobile-filter-chip ${activeFilter === 'PICKED_UP' ? 'active' : ''}`}
          onClick={() => handleFilterChange('PICKED_UP')}
        >
          Picked Up
        </button>
        <button
          type="button"
          className={`mobile-filter-chip ${activeFilter === 'OUT_FOR_DELIVERY' ? 'active' : ''}`}
          onClick={() => handleFilterChange('OUT_FOR_DELIVERY')}
        >
          Out for Delivery
        </button>
        <button
          type="button"
          className={`mobile-filter-chip ${activeFilter === 'COMPLETED' ? 'active' : ''}`}
          onClick={() => handleFilterChange('COMPLETED')}
        >
          History
        </button>
      </nav>

      {/* Realtime New Dispatch Banner */}
      {newDispatchAlert && (
        <aside className="dispatch-alert-banner" role="alert">
          <div className="dispatch-alert-left">
            <svg
              className="dispatch-alert-icon"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <span>{newDispatchAlert}</span>
          </div>
          <button
            type="button"
            className="dispatch-alert-close-btn"
            onClick={() => setNewDispatchAlert(null)}
            aria-label="Dismiss alert"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </aside>
      )}

      {/* Desktop Dashboard Metrics Bar (Visible >= 1024px) */}
      <section className="desktop-dashboard-container" aria-label="Terminal KPI Overview">
        <div className="desktop-metrics-grid">
          <div className="desktop-metric-card">
            <div className="desktop-metric-info">
              <span className="desktop-metric-label">Active Orders</span>
              <span className="desktop-metric-value">{activeOrders.length}</span>
            </div>
            <div className="desktop-metric-icon blue" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="18.5" cy="17.5" r="3.5" />
                <circle cx="5.5" cy="17.5" r="3.5" />
                <circle cx="15" cy="5" r="1" />
                <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
              </svg>
            </div>
          </div>

          <div className="desktop-metric-card">
            <div className="desktop-metric-info">
              <span className="desktop-metric-label">COD Cash to Collect</span>
              <span className="desktop-metric-value">
                Rs. {totalCODToCollect.toLocaleString()}
              </span>
            </div>
            <div className="desktop-metric-icon amber" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <rect x="2" y="6" width="20" height="12" rx="2" />
                <circle cx="12" cy="12" r="2" />
                <path d="M6 12h.01M18 12h.01" />
              </svg>
            </div>
          </div>

          <div className="desktop-metric-card">
            <div className="desktop-metric-info">
              <span className="desktop-metric-label">Completed Today</span>
              <span className="desktop-metric-value">{completedTodayCount}</span>
            </div>
            <div className="desktop-metric-icon green" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
          </div>

          <div className="desktop-metric-card">
            <div className="desktop-metric-info">
              <span className="desktop-metric-label">On-Time Performance</span>
              <span className="desktop-metric-value">{completedTodayCount > 0 ? '100%' : '—'}</span>
            </div>
            <div className="desktop-metric-icon purple" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 14 14" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid or Empty State */}
      <div className="terminal-layout-body">
        {/* Open Order Broadcast & Instant Claim Pool Banner */}
        <ClaimPoolBanner
          riderId={riderId}
          riderName={riderName}
          supabase={supabase}
          onOrderClaimed={(claimedOrder) => {
            playDispatchNotificationChime();
            setNewDispatchAlert(`Run #${claimedOrder.order_number || claimedOrder.id} claimed! Added to Active Runs.`);
            fetchLiveOrders();
          }}
          playAlertChime={playDispatchNotificationChime}
        />

        {filteredOrders.length > 0 ? (
          <OrderGrid
            orders={filteredOrders}
            onUpdateStatus={handleUpdateStatus}
            onCancelOrder={handleCancelOrder}
            collapsedCardItems={collapsedCardItems}
            onToggleCollapsedItems={handleToggleCollapsedItems}
          />
        ) : (
          <EmptyState
            isOnline={isOnline}
            onToggleOnline={handleToggleOnline}
            riderName={riderName}
            onRefresh={() => {
              fetchLiveOrders();
              setNewDispatchAlert('Feed synchronized with active deliveries');
            }}
          />
        )}
      </div>
    </div>
  );
}

