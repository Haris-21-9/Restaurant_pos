'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

export interface ManagerPreferences {
  zone_filter?: string;
  terminal_filter?: string;
  pinned_notes?: string;
  theme?: string;
  notification_counts?: Record<string, number>;
}

export interface ManagerWorkspaceInfo {
  isAdminView: boolean;
  targetManagerId: string;
  targetManagerName: string;
  shiftRole: string;
  zoneFilter: string;
  setZoneFilter: (zone: string) => void;
  terminalFilter: string;
  setTerminalFilter: (terminal: string) => void;
  pinnedNotes: string;
  setPinnedNotes: (notes: string) => void;
  isHydrated: boolean;
  closeAdminView: () => void;
}

export function useManagerWorkspace(): ManagerWorkspaceInfo {
  const searchParams = useSearchParams();

  const paramManagerId = searchParams.get('manager_id');
  const paramAdminView = searchParams.get('admin_view') === 'true';

  const [targetManagerId, setTargetManagerId] = useState<string>(paramManagerId || '');
  const [targetManagerName, setTargetManagerName] = useState<string>('Manager');
  const [shiftRole, setShiftRole] = useState<string>('Floor Lead');
  const [zoneFilter, setZoneFilter] = useState<string>('ALL');
  const [terminalFilter, setTerminalFilter] = useState<string>('ALL');
  const [pinnedNotes, setPinnedNotes] = useState<string>('');
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  const auditLoggedRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const initialLoadDoneRef = useRef<boolean>(false);

  // 1. Resolve Target Manager Profile from Supabase
  useEffect(() => {
    async function resolveManager() {
      if (!paramManagerId) {
        setIsHydrated(true);
        return;
      }

      if (!isSupabaseConfigured) {
        setTargetManagerName('Asad Manager');
        setIsHydrated(true);
        return;
      }

      try {
        // Query employees table by id or employee_code
        const { data: empData, error } = await supabase
          .from('employees')
          .select('id, employee_code, name, role, department')
          .or(`employee_code.eq.${paramManagerId},id.eq.${paramManagerId}`)
          .maybeSingle();

        if (empData) {
          setTargetManagerId(empData.employee_code || String(empData.id));
          setTargetManagerName(empData.name);
          setShiftRole(empData.department || empData.role || 'Floor Lead');
        } else {
          // Fallback to active attendances
          const { data: attData } = await supabase
            .from('attendances')
            .select('user_id, employee_name, role')
            .eq('user_id', paramManagerId)
            .maybeSingle();

          if (attData) {
            setTargetManagerName(attData.employee_name);
            setShiftRole(attData.role || 'Floor Lead');
          } else {
            setTargetManagerName('Asad Manager');
          }
        }
      } catch (err) {
        console.warn('[useManagerWorkspace] Error resolving manager profile:', err);
        setTargetManagerName('Asad Manager');
      }
    }

    resolveManager();
  }, [paramManagerId]);

  // 2. Hydration on Mount: Load saved preferences from public.manager_preferences
  useEffect(() => {
    async function hydratePreferences() {
      const activeId = paramManagerId || 'default_manager';
      if (!isSupabaseConfigured) {
        setIsHydrated(true);
        initialLoadDoneRef.current = true;
        return;
      }

      try {
        const { data: prefs, error } = await supabase
          .from('manager_preferences')
          .select('*')
          .eq('manager_id', activeId)
          .maybeSingle();

        if (prefs && !error) {
          if (prefs.zone_filter) setZoneFilter(prefs.zone_filter);
          if (prefs.terminal_filter) setTerminalFilter(prefs.terminal_filter);
          if (prefs.pinned_notes !== undefined) setPinnedNotes(prefs.pinned_notes);
        }
      } catch (err) {
        console.warn('[useManagerWorkspace] Preferences hydration notice:', err);
      } finally {
        setIsHydrated(true);
        initialLoadDoneRef.current = true;
      }
    }

    hydratePreferences();
  }, [paramManagerId]);

  // 3. Admin Audit Trail Logging on Mount
  useEffect(() => {
    if (paramAdminView && !auditLoggedRef.current && targetManagerName !== 'Manager') {
      auditLoggedRef.current = true;
      const logAudit = async () => {
        if (!isSupabaseConfigured) return;
        try {
          await supabase.from('system_activity_logs').insert({
            terminal: 'MANAGER',
            terminal_badge: 'MGR',
            actor: 'Admin (Admin)',
            page_name: 'Manager Overview Dashboard',
            route: `/?manager_id=${paramManagerId}&admin_view=true`,
            category: 'admin_oversight',
            action: `Admin accessed Manager Dashboard (${targetManagerName})`,
            description: `Admin oversight session initiated for Manager: ${targetManagerName}`,
            event_title: 'Admin Manager Access',
            event_category: 'SUPERVISOR',
            actor_name: 'Admin',
            created_at: new Date().toISOString(),
          });
        } catch (err) {
          console.warn('[useManagerWorkspace] Audit logging notice:', err);
        }
      };

      logAudit();
    }
  }, [paramAdminView, paramManagerId, targetManagerName]);

  // 4. Debounced Auto-Persist (400ms) to public.manager_preferences
  useEffect(() => {
    if (!initialLoadDoneRef.current) return;
    const activeId = targetManagerId || paramManagerId;
    if (!activeId || !isSupabaseConfigured) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        await supabase.from('manager_preferences').upsert(
          {
            manager_id: activeId,
            zone_filter: zoneFilter,
            terminal_filter: terminalFilter,
            pinned_notes: pinnedNotes,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'manager_id' }
        );
      } catch (err) {
        console.warn('[useManagerWorkspace] Auto-persist error:', err);
      }
    }, 400);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [zoneFilter, terminalFilter, pinnedNotes, targetManagerId, paramManagerId]);

  // 5. Close Admin View Handler
  const closeAdminView = useCallback(() => {
    try {
      window.close();
    } catch {
      // Fallback if window cannot be closed by script
    }
    const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:8080';
    window.location.href = `${adminUrl.replace(/\/+$/, '')}/manager`;
  }, []);

  return {
    isAdminView: paramAdminView,
    targetManagerId: targetManagerId || paramManagerId || '',
    targetManagerName,
    shiftRole,
    zoneFilter,
    setZoneFilter,
    terminalFilter,
    setTerminalFilter,
    pinnedNotes,
    setPinnedNotes,
    isHydrated,
    closeAdminView,
  };
}

