import { supabase, isSupabaseConfigured, subscribeToEmployees } from './supabaseClient';
import { ManagerProfile } from './types';
import { CURRENT_MANAGER } from './mockData';

const envMgrApi = process.env.NEXT_PUBLIC_BACKEND_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
const isVercelMgr =
  typeof window !== 'undefined'
    ? window.location.hostname.endsWith('.vercel.app')
    : Boolean(process.env.VERCEL);
const BACKEND_API_URL =
  envMgrApi && (!isVercelMgr || !envMgrApi.includes('127.0.0.1'))
    ? envMgrApi
    : isVercelMgr
      ? 'https://restaurant-backend-iota.vercel.app/api'
      : 'http://127.0.0.1:8000/api';

/**
 * Format raw database/backend employee record into standard ManagerProfile
 */
export function formatManagerProfile(row: any): ManagerProfile {
  return {
    id: row.id,
    name: row.name || 'Asad',
    role: row.role || 'Store Manager',
    employeeCode: row.employee_code || row.employeeCode || 'EMP-PQ809',
    email: row.email || 'asad@gmail.com',
    phone: row.phone || '+92 300 2312122',
    department: row.department || 'Front Desk',
    shiftTiming: row.shift_timing || row.shiftTiming || 'Morning (09:00 AM - 05:00 PM)',
    status: row.status || 'Active',
    password: row.password || 'password123',
    avatar: row.avatar || '',
    isOnline: true,
    shiftDuration: row.shift_duration_formatted || 'Active Shift',
    accessLevel: 'OperationsLead',
    activeAlertsCount: 0,
  };
}

/**
 * Fetch all managers from the backend API or Supabase database
 */
export async function fetchAllManagers(): Promise<ManagerProfile[]> {
  const managersMap = new Map<string, ManagerProfile>();

  // 1. Try Supabase first
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .or('role.ilike.%manager%,role.ilike.%store manager%')
        .order('id', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        data.forEach((row: any) => {
          const profile = formatManagerProfile(row);
          managersMap.set(profile.employeeCode || String(profile.id), profile);
        });
        return Array.from(managersMap.values());
      }
    } catch {
      // quiet fallback
    }
  }

  // 2. Try Backend API only as server-side fallback
  if (managersMap.size === 0 && typeof window === 'undefined') {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 600);
      const res = await fetch(`${BACKEND_API_URL}/employees`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          data
            .filter((emp: any) => {
              const role = (emp.role || '').toLowerCase();
              return role.includes('manager');
            })
            .forEach((emp: any) => {
              const profile = formatManagerProfile(emp);
              managersMap.set(profile.employeeCode || String(profile.id), profile);
            });
        }
      }
    } catch {
      // Ignore backend offline errors
    }
  }

  const result = Array.from(managersMap.values());
  if (result.length === 0) {
    return [CURRENT_MANAGER];
  }
  return result;
}

/**
 * Fetch active manager matching criteria (code, email, or id) or default to Store Manager Asad
 */
export async function fetchManagerFromDatabase(criteria?: {
  id?: number | string;
  employeeCode?: string;
  email?: string;
  name?: string;
}): Promise<ManagerProfile> {
  // 1. Check Supabase database
  if (isSupabaseConfigured) {
    try {
      let query = supabase.from('employees').select('*');

      if (criteria?.employeeCode) {
        query = query.eq('employee_code', criteria.employeeCode);
      } else if (criteria?.email) {
        query = query.eq('email', criteria.email);
      } else if (criteria?.id) {
        query = query.eq('id', criteria.id);
      } else if (criteria?.name) {
        query = query.ilike('name', `%${criteria.name}%`);
      } else {
        // Default: find Store Manager Asad or any store manager
        query = query.or('employee_code.eq.EMP-PQ809,role.ilike.%Store Manager%,role.ilike.%Manager%');
      }

      const { data, error } = await query.limit(1);

      if (!error && data && data.length > 0) {
        const profile = formatManagerProfile(data[0]);
        if (typeof window !== 'undefined') {
          localStorage.setItem('pos_current_manager_data', JSON.stringify(profile));
        }
        return profile;
      }
    } catch {
      // quiet fallback
    }
  }

  // 2. Check Backend API only as server-side fallback
  if (typeof window === 'undefined') {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 600);
      const res = await fetch(`${BACKEND_API_URL}/employees`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          let match: any = null;
          if (criteria?.employeeCode) {
            match = data.find((e: any) => e.employee_code === criteria.employeeCode);
          } else if (criteria?.email) {
            match = data.find((e: any) => e.email?.toLowerCase() === criteria.email?.toLowerCase());
          } else if (criteria?.id) {
            match = data.find((e: any) => String(e.id) === String(criteria.id));
          } else if (criteria?.name) {
            match = data.find((e: any) => e.name?.toLowerCase().includes(criteria.name!.toLowerCase()));
          } else {
            match = data.find(
              (e: any) =>
                e.employee_code === 'EMP-PQ809' ||
                (e.role && e.role.toLowerCase().includes('manager'))
            );
          }

          if (match) {
            const profile = formatManagerProfile(match);
            return profile;
          }
        }
      }
    } catch {
      // quiet fallback
    }
  }

  // 3. Fallback to cached profile in localStorage if available
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('pos_current_manager_data');
      if (cached) {
        return JSON.parse(cached);
      }
    } catch {
      // Ignore json parse error
    }
  }

  return CURRENT_MANAGER;
}

/**
 * Update Manager Profile in Backend API and Supabase Database
 * Ensures persistence whenever manager updates credentials or contact information
 */
export async function updateManagerProfile(
  id: number | string,
  updates: Partial<ManagerProfile>
): Promise<{ success: boolean; data?: ManagerProfile; error?: string }> {
  const payload: any = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.email !== undefined) payload.email = updates.email;
  if (updates.phone !== undefined) payload.phone = updates.phone;
  if (updates.shiftTiming !== undefined) payload.shift_timing = updates.shiftTiming;
  if (updates.department !== undefined) payload.department = updates.department;
  if (updates.role !== undefined) payload.role = updates.role;
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.password !== undefined && updates.password.trim() !== '') {
    payload.password = updates.password;
  }
  payload.updated_at = new Date().toISOString();

  let updatedData: any = null;
  let backendSuccess = false;
  let supabaseSuccess = false;

  // 1. Update in Laravel Backend API
  try {
    const res = await fetch(`${BACKEND_API_URL}/employees/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      backendSuccess = true;
      updatedData = await res.json();
    }
  } catch (err: any) {
    console.warn('Backend API update warning:', err.message);
  }

  // 2. Update directly in Supabase Database
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('employees')
        .update(payload)
        .eq('id', id)
        .select();

      if (!error && data && data.length > 0) {
        supabaseSuccess = true;
        if (!updatedData) {
          updatedData = data[0];
        }
      }
    } catch (err: any) {
      console.warn('Supabase database update warning:', err.message);
    }
  }

  if (backendSuccess || supabaseSuccess || updatedData) {
    const finalProfile = formatManagerProfile({
      ...payload,
      id,
      ...(updatedData || {}),
    });

    // Update localStorage cache
    if (typeof window !== 'undefined') {
      localStorage.setItem('pos_current_manager_data', JSON.stringify(finalProfile));
      if (finalProfile.name) localStorage.setItem('pos_current_cashier', finalProfile.name);
      if (finalProfile.email) localStorage.setItem('pos_current_email', finalProfile.email);
      if (finalProfile.employeeCode) localStorage.setItem('pos_current_code', finalProfile.employeeCode);
      if (finalProfile.role) localStorage.setItem('pos_current_role', finalProfile.role);
    }

    return { success: true, data: finalProfile };
  }

  return {
    success: false,
    error: 'Failed to update manager profile in database and backend API',
  };
}

/**
 * Subscribe to realtime updates when Admin creates or updates an employee in Employee Management
 */
export function subscribeToManagerChanges(
  onManagerEvent: (manager: ManagerProfile, eventType: 'INSERT' | 'UPDATE' | 'DELETE') => void
) {
  return subscribeToEmployees((payload: any) => {
    const eventType = payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE';
    const record = payload.new || payload.old;

    if (!record) return;

    const role = (record.role || '').toLowerCase();
    // Only trigger if role is Store Manager or Manager
    if (role.includes('manager')) {
      const profile = formatManagerProfile(record);
      onManagerEvent(profile, eventType);
    }
  });
}
