import { supabase, isSupabaseConfigured } from './supabaseClient';
import { OrderTicketType, StaffMember, ManagerProfile } from './types';
import { CURRENT_MANAGER } from './mockData';

const envApi =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  (process.env.NEXT_PUBLIC_BACKEND_URL
    ? `${process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, '')}/api`
    : '');
const isVercelHost =
  typeof window !== 'undefined'
    ? window.location.hostname.endsWith('.vercel.app')
    : Boolean(process.env.VERCEL);
const BACKEND_API_URL = (
  envApi && (!isVercelHost || !envApi.includes('127.0.0.1'))
    ? envApi
    : isVercelHost
      ? 'https://restaurant-backend-iota.vercel.app/api'
      : 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');

/**
 * Fetch floor orders from live Supabase table or return empty array if no records
 */
export async function fetchFloorOrders(): Promise<OrderTicketType[]> {
  if (!isSupabaseConfigured) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      if (data.length === 0) return [];
      return data.map((row: any) => {
        // Calculate elapsed minutes from created_at
        const createdDate = row.created_at ? new Date(row.created_at) : new Date();
        const elapsedMinutes = Math.max(0, Math.round((Date.now() - createdDate.getTime()) / 60000));

        const status = row.status || 'in_prep';
        const urgency =
          elapsedMinutes > 20 || status === 'delayed'
            ? 'critical'
            : elapsedMinutes >= 12
            ? 'warning'
            : 'normal';

        return {
          id: String(row.id),
          orderNumber: row.order_number || `#${String(row.id).slice(-4)}`,
          tableNumber: row.table_number || row.table || 'Table --',
          cashierName: row.cashier_name || row.cashier || 'Cashier Station',
          serverName: row.server_name || row.server || 'Expediter',
          orderType: row.order_type || 'Dine-In',
          createdAt: row.created_at || new Date().toISOString(),
          elapsedMinutes,
          status,
          urgency,
          totalAmount: Number(row.grand_total || row.total_amount || row.total || row.subtotal || 0),
          paxCount: Number(row.pax_count || 1),
          specialInstructions: row.special_instructions || row.notes || undefined,
          items: Array.isArray(row.items)
            ? row.items.map((item: any, idx: number) => ({
                id: item.id || `item-${idx}`,
                name: item.name || 'Dish',
                quantity: Number(item.quantity || 1),
                price: Number(item.price || 0),
                notes: item.notes || undefined,
                station: item.station || 'Grill',
                isCompleted: Boolean(item.is_completed),
              }))
            : [],
        };
      });
    }

    return [];
  } catch (err) {
    console.warn('Failed to query orders table:', err);
    return [];
  }
}

/**
 * Helper to check if role or name corresponds to manager or admin
 * Excludes manager tags/roles so the manager view only reflects operational staff
 */
export function isManagerOrAdminRole(role?: string, name?: string): boolean {
  const r = (role || '').toLowerCase().trim();
  const n = (name || '').toLowerCase().trim();
  return (
    r.includes('manager') ||
    r.includes('store manager') ||
    r.includes('general manager') ||
    r.includes('admin') ||
    r.includes('owner') ||
    n === 'manager' ||
    n === 'admin'
  );
}

function parseEmployeeStatus(raw?: string): 'active' | 'break' | 'off' {
  const s = (raw || '').toLowerCase().trim();
  if (s === 'on duty' || s === 'active' || s === 'present' || s === 'clocked in') {
    return 'active';
  }
  if (s === 'break' || s === 'on break' || s === 'meal break') {
    return 'break';
  }
  return 'off';
}

function parseShiftStartTime(timing?: string): string {
  const t = (timing || '').trim();
  if (!t || t.toLowerCase() === 'no schedule' || t.toLowerCase() === 'none') {
    return '09:00 AM';
  }
  const parenMatch = t.match(/\((.*?)\s*-\s*(.*?)\)/);
  if (parenMatch) {
    return parenMatch[1].trim();
  }
  if (t.includes('-')) {
    return t.split('-')[0].trim();
  }
  return '09:00 AM';
}

function parseShiftDuration(timing?: string, durationFormatted?: string): string {
  const t = (timing || '').trim();
  if (t && t.toLowerCase() !== 'no schedule' && t.toLowerCase() !== 'none') {
    return t;
  }
  if (durationFormatted && durationFormatted !== '—') {
    return durationFormatted;
  }
  return 'Morning (09:00 AM - 05:00 PM)';
}

/**
 * Fetch active staff members and shift logs from Supabase employees table & backend
 * Excludes manager and admin accounts so manager view only reflects operational staff
 */
export async function fetchStaffMembers(): Promise<StaffMember[]> {
  const staffList: StaffMember[] = [];

  // 1. Try Supabase employees table (matching Admin Dashboard data source)
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('name', { ascending: true });

      if (!error && Array.isArray(data)) {
        const filtered = data.filter((row: any) => !isManagerOrAdminRole(row.role, row.name));
        return filtered.map((row: any) => ({
          id: String(row.id),
          name: row.name || 'Staff Member',
          role: row.role || 'Cashier',
          shiftStart: parseShiftStartTime(row.shift_timing),
          shiftDuration: parseShiftDuration(row.shift_timing, row.shift_duration_formatted),
          status: parseEmployeeStatus(row.status),
          assignedStation: row.department || 'Front Desk',
          avatar: '',
          ordersHandledToday: row.role?.toLowerCase().includes('cashier') ? 12 : 0,
          employeeCode: row.employee_code,
          email: row.email,
          phone: row.phone,
          department: row.department,
          shiftHours: Number(row.shift_hours || 0),
          days: Number(row.days || 1),
          shiftTiming: row.shift_timing || 'Morning (09:00 AM - 05:00 PM)',
          shiftDurationFormatted: row.shift_duration_formatted,
        }));
      }
    } catch {
      // quiet fallback
    }
  }

  // 2. Try Backend API employees endpoint only on server-side
  if (typeof window === 'undefined') {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 600);
      const res = await fetch(`${BACKEND_API_URL}/employees`, {
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const filtered = data.filter((row: any) => !isManagerOrAdminRole(row.role, row.name));
          return filtered.map((row: any) => ({
            id: String(row.id),
            name: row.name || 'Staff Member',
            role: row.role || 'Cashier',
            shiftStart: parseShiftStartTime(row.shift_timing),
            shiftDuration: parseShiftDuration(row.shift_timing, row.shift_duration_formatted),
            status: parseEmployeeStatus(row.status),
            assignedStation: row.department || 'Front Desk',
            avatar: '',
            ordersHandledToday: row.role?.toLowerCase().includes('cashier') ? 12 : 0,
            employeeCode: row.employee_code,
            email: row.email,
            phone: row.phone,
            department: row.department,
            shiftHours: Number(row.shift_hours || 0),
            days: Number(row.days || 1),
            shiftTiming: row.shift_timing || 'Morning (09:00 AM - 05:00 PM)',
            shiftDurationFormatted: row.shift_duration_formatted,
          }));
        }
      }
    } catch {
      // ignore
    }
  }

  return staffList;
}

/**
 * Fetch manager profile using managerService
 */
export async function fetchManagerProfile(): Promise<ManagerProfile> {
  const { fetchManagerFromDatabase } = await import('./managerService');
  return fetchManagerFromDatabase();
}

export interface NotificationsApiResponse {
  success: boolean;
  unread_count: number;
  counts: {
    all: number;
    unread: number;
    order_delay: number;
    kitchen_delay: number;
    shift_alert: number;
    issue: number;
  };
  notifications: import('./types').SystemNotification[];
}

/**
 * Fetch manager notifications from Laravel API with Supabase fallback
 */
export async function fetchNotifications(
  type: string = 'all',
  isRead?: boolean
): Promise<NotificationsApiResponse> {
  const defaultResp: NotificationsApiResponse = {
    success: true,
    unread_count: 0,
    counts: { all: 0, unread: 0, order_delay: 0, kitchen_delay: 0, shift_alert: 0, issue: 0 },
    notifications: [],
  };

  // 1. Query internal Next.js API route (/api/notifications)
  try {
    const params = new URLSearchParams();
    if (type && type !== 'all') params.append('type', type);
    if (typeof isRead === 'boolean') params.append('is_read', String(isRead));

    const res = await fetch(`/api/notifications${params.toString() ? `?${params.toString()}` : ''}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      return data;
    }
  } catch {
    // quiet fallback
  }

  // 2. Direct Supabase database fallback
  if (isSupabaseConfigured) {
    try {
      let query = supabase.from('notifications').select('*').order('created_at', { ascending: false });
      if (type && type !== 'all') query = query.eq('type', type);
      if (typeof isRead === 'boolean') query = query.eq('is_read', isRead);

      const { data, error } = await query.limit(50);
      if (!error && data) {
        const unread = data.filter((n: any) => !n.is_read).length;
        return {
          success: true,
          unread_count: unread,
          counts: {
            all: data.length,
            unread,
            order_delay: data.filter((n: any) => n.type === 'order_delay').length,
            kitchen_delay: data.filter((n: any) => n.type === 'kitchen_delay').length,
            shift_alert: data.filter((n: any) => n.type === 'shift_alert').length,
            issue: data.filter((n: any) => n.type === 'issue').length,
          },
          notifications: data,
        };
      }
    } catch {
      // quiet fallback
    }
  }

  return defaultResp;
}

/**
 * Mark a single alert as read
 */
export async function markNotificationAsRead(id: number | string): Promise<boolean> {
  try {
    const res = await fetch(`/api/notifications/${id}/dismiss`, {
      method: 'PATCH',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) return true;
  } catch {
    // quiet fallback
  }

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true, status: 'resolved' })
        .eq('id', id);
      return !error;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Mark all alerts as read
 */
export async function markAllNotificationsAsRead(): Promise<boolean> {
  try {
    const res = await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) return true;
  } catch {
    // quiet fallback
  }

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true, status: 'resolved' })
        .eq('is_read', false);
      return !error;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Create a new notification alert (from employee flag or automated 20m order delay)
 */
export async function createNotificationAlert(
  data: Partial<import('./types').SystemNotification>
): Promise<boolean> {
  try {
    const res = await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    if (res.ok) return true;
  } catch {
    // quiet fallback
  }

  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase.from('notifications').insert([data]);
      return !error;
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Fetch live attendance summary from internal Manager Attendance API
 */
export async function fetchAttendanceSummary() {
  try {
    const res = await fetch('/api/manager/attendance', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      const records = data.attendances || [];
      const onDuty = records.filter((r: any) => r.status === 'active').length;
      return {
        total_shifts_today: records.length,
        on_duty_count: onDuty,
        off_duty_count: records.length - onDuty,
        records,
      };
    }
  } catch {
    // quiet fallback
  }
  return null;
}

/**
 * Fetch detailed attendance records from internal Manager Attendance API
 */
export async function fetchAttendanceRecords() {
  try {
    const res = await fetch('/api/manager/attendance', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      return data.attendances || [];
    }
  } catch {
    // quiet fallback
  }
  return [];
}

/**
 * Fetch manager attendance summary & weekly coverage chart
 */
export async function fetchManagerAttendanceSummary(date?: string) {
  try {
    const query = date ? `?mode=summary&date=${encodeURIComponent(date)}` : '?mode=summary';
    const res = await fetch(`/api/manager/attendance${query}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // quiet fallback
  }
  return null;
}

/**
 * Fetch individual employee monthly attendance calendar
 */
export async function fetchEmployeeAttendance(
  employeeId: string | number,
  month?: number,
  year?: number
) {
  try {
    const now = new Date();
    const m = month ?? now.getMonth() + 1;
    const y = year ?? now.getFullYear();
    const res = await fetch(
      `/api/manager/attendance?user_id=${encodeURIComponent(String(employeeId))}&month=${m}&year=${y}`,
      {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      }
    );
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // quiet fallback
  }
  return null;
}

/**
 * Trigger backend Clock-In for an employee
 */
export async function clockInEmployee(employeeId: string | number, name?: string) {
  try {
    const res = await fetch('/api/manager/attendance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        action: 'clock-in',
        employee_id: employeeId,
        user_id: employeeId,
        name,
      }),
    });
    if (res.ok) return await res.json();
  } catch {
    // quiet fallback
  }
  return null;
}

/**
 * Trigger backend Clock-Out for an employee (evaluates Half Day, Few Hours, Overtime, Full Day)
 */
export async function clockOutEmployee(employeeId: string | number) {
  try {
    const res = await fetch('/api/manager/attendance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        action: 'clock-out',
        employee_id: employeeId,
        user_id: employeeId,
      }),
    });
    if (res.ok) return await res.json();
  } catch {
    // quiet fallback
  }
  return null;
}

/**
 * Toggle meal break status for an employee
 */
export async function toggleEmployeeBreak(employeeId: string | number, nextStatus: 'On Break' | 'On Duty') {
  try {
    const res = await fetch('/api/manager/attendance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        action: 'toggle-break',
        employee_id: employeeId,
        user_id: employeeId,
        status: nextStatus,
      }),
    });
    if (res.ok) return await res.json();
  } catch {
    // quiet fallback
  }
  return null;
}

/**
 * Record/update attendance or leave status for a specific date
 */
export async function recordEmployeeLeave(payload: {
  employee_id: string | number;
  date: string;
  status: 'Present' | 'Late' | 'Half Day' | 'Full Day Leave' | 'Absent';
  leave_hours?: number;
  sign_in_time?: string;
  sign_out_time?: string;
  notes?: string;
}) {
  try {
    const res = await fetch('/api/manager/attendance', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        action: 'record-leave',
        ...payload,
      }),
    });
    if (res.ok) return await res.json();
  } catch {
    // quiet fallback
  }
  return null;
}

export interface ApiInventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  costPerUnit: number;
  lastUpdated: string;
  imageUrl?: string;
  productId?: number;
}

/**
 * Fetch live inventory items matching Admin Dashboard inventory API
 * Queries Laravel API (/api/inventory) with resilient Supabase fallback
 */
export async function fetchInventoryItems(): Promise<ApiInventoryItem[]> {
  // 1. Direct Supabase query (identically structured to Admin SWR fallback)
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('inventories')
        .select('*, product:products(*, category:categories(*))')
        .order('id', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((inv: any) => {
          const prodPrice =
            typeof inv.product?.price === 'number'
              ? inv.product.price
              : parseFloat(inv.product?.price) || 0;
          const cost =
            typeof inv.product?.cost_price === 'number' && inv.product.cost_price > 0
              ? inv.product.cost_price
              : prodPrice > 0
              ? Number((prodPrice * 0.45).toFixed(2))
              : 15;

          return {
            id: String(inv.id),
            productId: inv.product_id,
            name: inv.product?.name || `Product #${inv.product_id || inv.id}`,
            sku: inv.product?.sku || `#INV-${String(inv.id).padStart(3, '0')}`,
            category: inv.product?.category?.name || 'General Kitchen',
            currentStock: Math.max(0, Math.round(Number(inv.quantity_in_stock) || 0)),
            minStock: Math.max(0, Math.round(Number(inv.reorder_level) || 5)),
            maxStock: Math.max(80, Math.round((Number(inv.reorder_level) || 5) * 5)),
            unit: 'units',
            costPerUnit: cost,
            lastUpdated: inv.updated_at
              ? new Date(inv.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : 'Recently',
            imageUrl: inv.product?.image_url,
          };
        });
      }
    } catch {
      // quiet fallback
    }
  }

  // 2. Server-side only fallback
  if (typeof window === 'undefined') {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 600);
      const res = await fetch(`${BACKEND_API_URL}/inventory`, {
        headers: { Accept: 'application/json' },
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          return data.map((inv: any) => ({
            id: String(inv.id),
            productId: inv.product_id,
            name: inv.product?.name || `Product #${inv.product_id || inv.id}`,
            sku: inv.product?.sku || `#INV-${String(inv.id).padStart(3, '0')}`,
            category: inv.product?.category?.name || 'General Kitchen',
            currentStock: Math.max(0, Math.round(Number(inv.quantity_in_stock) || 0)),
            minStock: Math.max(0, Math.round(Number(inv.reorder_level) || 5)),
            maxStock: Math.max(80, Math.round((Number(inv.reorder_level) || 5) * 5)),
            unit: 'units',
            costPerUnit: 15,
            lastUpdated: 'Recently',
            imageUrl: inv.product?.image_url,
          }));
        }
      }
    } catch {
      // ignore
    }
  }

  return [];
}

/**
 * Update stock level for an inventory item (Admin API & Supabase sync)
 */
export async function updateInventoryItemStock(
  inventoryId: string | number,
  newStock: number,
  reorderLevel?: number
): Promise<boolean> {
  const idNum = Number(inventoryId);
  const qty = Math.max(0, Math.round(newStock));

  // 1. Direct Supabase update
  if (isSupabaseConfigured) {
    try {
      const updatePayload: Record<string, any> = {
        quantity_in_stock: qty,
        updated_at: new Date().toISOString(),
      };
      if (reorderLevel !== undefined) {
        updatePayload.reorder_level = reorderLevel;
      }
      const { error } = await supabase
        .from('inventories')
        .update(updatePayload)
        .eq('id', idNum);
      if (!error) return true;
    } catch {
      // quiet fallback
    }
  }

  // 2. Server-side only update
  if (typeof window === 'undefined') {
    try {
      const res = await fetch(`${BACKEND_API_URL}/inventory/${idNum}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          quantity_in_stock: qty,
          ...(reorderLevel !== undefined ? { reorder_level: reorderLevel } : {}),
        }),
      });
      if (res.ok) return true;
    } catch {
      // ignore
    }
  }

  return false;
}
