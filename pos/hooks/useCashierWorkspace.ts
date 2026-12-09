'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { useCart, CartItem } from '@/context/CartContext';
import { toast } from 'sonner';

export interface CashierWorkspaceInfo {
  isSupervisorMode: boolean;
  isAdminView: boolean;
  supervisorName: string;
  supervisorRole: string;
  targetCashierId: string;
  targetCashierName: string;
  stationName: string;
  registerSession: any | null;
  isHydrated: boolean;
  logSupervisorAction: (actionText: string) => Promise<void>;
}

export function useCashierWorkspace(): CashierWorkspaceInfo {
  const searchParams = useSearchParams();
  const supabase = createClient();
  const { cart, setCart, setCashierName, setCashierCode, grandTotal, orderType, customerName, tableNumber } = useCart();

  // URL Query Parameters Resolution
  const paramCashierId = searchParams.get('cashier_id');
  const paramAdminView = searchParams.get('admin_view') === 'true';
  const paramStation = searchParams.get('station');
  const paramUserRole = searchParams.get('user_role');
  const paramUserName = searchParams.get('user_name');

  const storedRole = typeof window !== 'undefined' ? localStorage.getItem('pos_current_role') || localStorage.getItem('user_role') : '';
  const storedName = typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') || localStorage.getItem('user_name') : '';

  const activeRole = paramAdminView ? 'Admin' : (paramUserRole || storedRole || 'Cashier');
  const supervisorName = paramAdminView ? 'Admin' : (paramUserName || storedName || 'Supervisor');

  const isSupervisorMode = Boolean(
    paramCashierId &&
    (paramAdminView || activeRole.toLowerCase().includes('manager') || activeRole.toLowerCase().includes('admin'))
  );

  const [targetCashierId, setTargetCashierId] = useState<string>(paramCashierId || '');
  const [targetCashierName, setTargetCashierName] = useState<string>('Cashier');
  const [stationName, setStationName] = useState<string>(paramStation || 'POS #01');
  const [registerSession, setRegisterSession] = useState<any | null>(null);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  const auditLoggedRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const initialLoadDoneRef = useRef<boolean>(false);

  // 1. Resolve Target Cashier Profile from Supabase
  useEffect(() => {
    async function resolveCashier() {
      if (!paramCashierId) return;

      try {
        // Query employees by employee_code or id
        const { data: empData } = await supabase
          .from('employees')
          .select('id, employee_code, name, role')
          .or(`employee_code.eq.${paramCashierId},id.eq.${paramCashierId}`)
          .maybeSingle();

        if (empData) {
          setTargetCashierId(empData.employee_code || String(empData.id));
          setTargetCashierName(empData.name);
          setCashierName(empData.name);
          setCashierCode(empData.employee_code || String(empData.id));
        } else {
          // Fallback to register session
          const { data: session } = await supabase
            .from('pos_register_sessions')
            .select('*')
            .eq('cashier_id', paramCashierId)
            .maybeSingle();

          if (session) {
            setTargetCashierName(session.cashier_name);
            setStationName(session.terminal_name || paramStation || 'POS #01');
            setCashierName(session.cashier_name);
            setCashierCode(session.cashier_id);
          }
        }
      } catch (err) {
        console.warn('[useCashierWorkspace] Error resolving cashier profile:', err);
      }
    }

    resolveCashier();
  }, [paramCashierId, paramStation, setCashierName, setCashierCode, supabase]);

  // 2. Hydration on Mount: Load saved cart, register session & preferences
  useEffect(() => {
    async function hydrateWorkspace() {
      const activeId = paramCashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_code') : null);
      if (!activeId) {
        setIsHydrated(true);
        return;
      }

      try {
        // A. Load active register session
        const { data: sessionData } = await supabase
          .from('pos_register_sessions')
          .select('*')
          .eq('cashier_id', activeId)
          .eq('status', 'OPEN')
          .maybeSingle();

        if (sessionData) {
          setRegisterSession(sessionData);
          if (sessionData.terminal_name && !paramStation) {
            setStationName(sessionData.terminal_name);
          }
        }

        // B. Load active/held cart
        const { data: cartData } = await supabase
          .from('pos_saved_carts')
          .select('*')
          .eq('cashier_id', activeId)
          .eq('status', 'active')
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (cartData && Array.isArray(cartData.cart_items) && cartData.cart_items.length > 0) {
          setCart(cartData.cart_items as CartItem[]);
          toast.success(`Hydrated active cart with ${cartData.cart_items.length} items from database.`);
        }

        setIsHydrated(true);
        initialLoadDoneRef.current = true;
      } catch (err) {
        console.warn('[useCashierWorkspace] Hydration error:', err);
        setIsHydrated(true);
      }
    }

    hydrateWorkspace();
  }, [paramCashierId, paramStation, setCart, supabase]);

  // 3. Supervisor Audit Trail Logging on Mount
  useEffect(() => {
    if (isSupervisorMode && !auditLoggedRef.current && targetCashierName !== 'Cashier') {
      auditLoggedRef.current = true;
      const logAction = async () => {
        try {
          await supabase.from('system_activity_logs').insert({
            terminal: 'POS Terminal',
            terminal_badge: 'POS',
            actor: `${supervisorName} (${activeRole})`,
            page_name: 'Live Cashier Workspace',
            route: `/terminal?cashier_id=${paramCashierId}${paramAdminView ? '&admin_view=true' : ''}`,
            category: paramAdminView ? 'admin_oversight' : 'supervisor_access',
            action: paramAdminView
              ? `Admin accessed POS Terminal as Cashier: ${targetCashierName} (${stationName})`
              : `Supervisor ${supervisorName} accessed POS Terminal (${stationName} • ${targetCashierName}) — Database hydration synchronized`,
            created_at: new Date().toISOString(),
          });
        } catch (err) {
          console.warn('[useCashierWorkspace] Audit logging notice:', err);
        }
      };
      logAction();
    }
  }, [isSupervisorMode, paramAdminView, supervisorName, activeRole, paramCashierId, stationName, targetCashierName, supabase]);

  // 4. Debounced Auto-Persist (400ms) to public.pos_saved_carts
  useEffect(() => {
    if (!initialLoadDoneRef.current) return;
    const activeId = targetCashierId || paramCashierId;
    if (!activeId) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        if (cart.length > 0) {
          // Upsert active cart
          await supabase.from('pos_saved_carts').upsert(
            {
              cashier_id: activeId,
              station_name: stationName,
              cart_items: cart,
              cart_metadata: {
                order_type: orderType,
                customer_name: customerName,
                table_number: tableNumber,
              },
              customer_name: customerName || null,
              total_amount: grandTotal || 0,
              status: 'active',
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'cashier_id,status' }
          );
        } else {
          // When cart is empty/cleared, update status to completed or discarded
          await supabase
            .from('pos_saved_carts')
            .update({ status: 'completed', updated_at: new Date().toISOString() })
            .eq('cashier_id', activeId)
            .eq('status', 'active');
        }
      } catch (err) {
        console.warn('[useCashierWorkspace] Auto-persist error:', err);
      }
    }, 400);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [cart, grandTotal, orderType, customerName, tableNumber, targetCashierId, paramCashierId, stationName, supabase]);

  // Log custom supervisor modification actions
  const logSupervisorAction = useCallback(
    async (actionText: string) => {
      if (!isSupervisorMode) return;
      try {
        await supabase.from('system_activity_logs').insert({
          terminal: 'POS Terminal',
          terminal_badge: 'POS',
          actor: `${supervisorName} (${activeRole})`,
          page_name: 'Cashier Terminal',
          route: `/terminal?cashier_id=${targetCashierId || paramCashierId}`,
          category: 'supervisor_action',
          action: actionText,
          created_at: new Date().toISOString(),
        });
      } catch (err) {
        console.warn('[useCashierWorkspace] Action logging notice:', err);
      }
    },
    [isSupervisorMode, supervisorName, activeRole, targetCashierId, paramCashierId, supabase]
  );

  return {
    isSupervisorMode,
    isAdminView: paramAdminView,
    supervisorName,
    supervisorRole: activeRole,
    targetCashierId: targetCashierId || paramCashierId || '',
    targetCashierName,
    stationName,
    registerSession,
    isHydrated,
    logSupervisorAction,
  };
}

