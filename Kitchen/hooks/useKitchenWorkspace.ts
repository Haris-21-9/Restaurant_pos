'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export interface KitchenPreferences {
  assigned_station?: string;
  theme?: 'light' | 'dark';
  sound_alerts_enabled?: boolean;
  status_filter?: 'ALL' | 'QUEUED' | 'PREPARING' | 'READY';
}

export interface KitchenWorkspaceInfo {
  isAdminView: boolean;
  targetChefId: string;
  targetChefName: string;
  assignedStation: string;
  setAssignedStation: (station: string) => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  soundAlertsEnabled: boolean;
  setSoundAlertsEnabled: (enabled: boolean) => void;
  statusFilter: 'ALL' | 'QUEUED' | 'PREPARING' | 'READY';
  setStatusFilter: (filter: 'ALL' | 'QUEUED' | 'PREPARING' | 'READY') => void;
  isHydrated: boolean;
  closeAdminView: () => void;
}

export function useKitchenWorkspace(): KitchenWorkspaceInfo {
  const searchParams = useSearchParams();
  const supabase = createClient();

  const paramKitchenUserId =
    searchParams.get('kitchen_user_id') ||
    searchParams.get('user_id') ||
    searchParams.get('chef_id') ||
    '';
  const paramAdminView = searchParams.get('admin_view') === 'true';

  const [targetChefId, setTargetChefId] = useState<string>(paramKitchenUserId);
  const [targetChefName, setTargetChefName] = useState<string>('Kitchen Staff');
  const [assignedStation, setAssignedStation] = useState<string>('Main Kitchen');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'QUEUED' | 'PREPARING' | 'READY'>('ALL');
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  const auditLoggedRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const initialLoadDoneRef = useRef<boolean>(false);

  // 1. Resolve Target Chef Profile from Supabase
  useEffect(() => {
    async function resolveChef() {
      if (!paramKitchenUserId) {
        setIsHydrated(true);
        return;
      }

      try {
        // Query employees table by id or employee_code
        const { data: empData, error } = await supabase
          .from('employees')
          .select('id, employee_code, name, role, department')
          .or(`employee_code.eq.${paramKitchenUserId},id.eq.${paramKitchenUserId}`)
          .maybeSingle();

        if (empData) {
          setTargetChefId(empData.employee_code || String(empData.id));
          setTargetChefName(empData.name);
          if (empData.role) {
            setAssignedStation(empData.role);
          }
        } else {
          // Fallback to active attendances
          const { data: attData } = await supabase
            .from('attendances')
            .select('user_id, employee_name, role')
            .eq('user_id', paramKitchenUserId)
            .maybeSingle();

          if (attData) {
            setTargetChefName((attData as any).employee_name || 'Chef');
            if ((attData as any).role) setAssignedStation((attData as any).role);
          } else {
            setTargetChefName('Tahir (Kitchen Supervisor)');
          }
        }
      } catch (err) {
        console.warn('[useKitchenWorkspace] Error resolving chef profile:', err);
        setTargetChefName('Tahir (Kitchen Supervisor)');
      }
    }

    resolveChef();
  }, [paramKitchenUserId, supabase]);

  // 2. Hydration on Mount: Load saved preferences from public.kitchen_preferences
  useEffect(() => {
    async function hydratePreferences() {
      const activeId = paramKitchenUserId || 'default_kitchen';

      try {
        const { data: prefs, error } = await supabase
          .from('kitchen_preferences')
          .select('*')
          .eq('kitchen_user_id', activeId)
          .maybeSingle();

        if (prefs && !error) {
          if (prefs.assigned_station) setAssignedStation(prefs.assigned_station);
          if (prefs.theme === 'light' || prefs.theme === 'dark') setTheme(prefs.theme);
          if (typeof prefs.sound_alerts_enabled === 'boolean') {
            setSoundAlertsEnabled(prefs.sound_alerts_enabled);
          }
          if (prefs.status_filter) setStatusFilter(prefs.status_filter);
        }
      } catch (err) {
        console.warn('[useKitchenWorkspace] Preferences hydration notice:', err);
      } finally {
        setIsHydrated(true);
        initialLoadDoneRef.current = true;
      }
    }

    hydratePreferences();
  }, [paramKitchenUserId, supabase]);

  // 3. Admin Audit Trail Logging on Mount
  useEffect(() => {
    if (paramAdminView && !auditLoggedRef.current && targetChefName !== 'Kitchen Staff') {
      auditLoggedRef.current = true;
      const logAudit = async () => {
        try {
          await supabase.from('system_activity_logs').insert({
            terminal: 'KITCHEN',
            terminal_badge: 'KDS',
            actor: 'Admin (Admin)',
            page_name: 'Kitchen Display System',
            route: `/?kitchen_user_id=${paramKitchenUserId}&admin_view=true`,
            category: 'admin_oversight',
            action: `Admin accessed Kitchen KDS (${targetChefName})`,
            description: `Admin oversight session initiated for Chef: ${targetChefName}`,
            event_title: 'Admin Kitchen Access',
            event_category: 'SUPERVISOR',
            actor_name: 'Admin',
            created_at: new Date().toISOString(),
          });
        } catch (err) {
          console.warn('[useKitchenWorkspace] Audit logging notice:', err);
        }
      };

      logAudit();
    }
  }, [paramAdminView, paramKitchenUserId, targetChefName, supabase]);

  // 4. Debounced Auto-Persist (400ms) to public.kitchen_preferences
  useEffect(() => {
    if (!initialLoadDoneRef.current) return;
    const activeId = targetChefId || paramKitchenUserId;
    if (!activeId) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        await supabase.from('kitchen_preferences').upsert(
          {
            kitchen_user_id: activeId,
            assigned_station: assignedStation,
            theme,
            sound_alerts_enabled: soundAlertsEnabled,
            status_filter: statusFilter,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'kitchen_user_id' }
        );
      } catch (err) {
        console.warn('[useKitchenWorkspace] Auto-persist error:', err);
      }
    }, 400);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [
    assignedStation,
    theme,
    soundAlertsEnabled,
    statusFilter,
    targetChefId,
    paramKitchenUserId,
    supabase,
  ]);

  // 5. Close Admin View Handler
  const closeAdminView = useCallback(() => {
    try {
      window.close();
    } catch {
      // Fallback
    }
    const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:8080';
    window.location.href = `${adminUrl.replace(/\/+$/, '')}/kds`;
  }, []);

  return {
    isAdminView: paramAdminView,
    targetChefId: targetChefId || paramKitchenUserId || '',
    targetChefName,
    assignedStation,
    setAssignedStation,
    theme,
    setTheme,
    soundAlertsEnabled,
    setSoundAlertsEnabled,
    statusFilter,
    setStatusFilter,
    isHydrated,
    closeAdminView,
  };
}

