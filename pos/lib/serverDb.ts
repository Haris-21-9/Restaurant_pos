import net from 'net';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const isSupabaseReachableConfig = Boolean(supabaseUrl && supabaseKey);

export const supabase =
  isSupabaseReachableConfig && supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// Live in-memory orders (starts clean, populated when cashiers place tickets)
let inMemoryOrders: any[] = [];


// Helper to check if external Laravel server is online (cached for 10s to avoid latency)
let lastLaravelCheckTime = 0;
let isLaravelReachable = false;
const LARAVEL_API = (
  process.env.LARAVEL_API_BASE_URL ||
  (process.env.NEXT_PUBLIC_BACKEND_URL
    ? `${process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/+$/, '')}/api`
    : '') ||
  (process.env.VERCEL
    ? 'https://restaurant-backend-iota.vercel.app/api'
    : 'http://127.0.0.1:8000/api')
).replace(/\/+$/, '');

export async function checkLaravelOnline(): Promise<boolean> {
  const now = Date.now();
  if (now - lastLaravelCheckTime < 10000) {
    return isLaravelReachable;
  }
  lastLaravelCheckTime = now;

  // For remote/Vercel backend URLs, probe /health via HTTP instead of localhost:8000 socket
  const isLocalBackend = LARAVEL_API.includes('127.0.0.1') || LARAVEL_API.includes('localhost');
  if (!isLocalBackend) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${LARAVEL_API}/health`, {
        method: 'GET',
        signal: controller.signal,
        cache: 'no-store',
      });
      clearTimeout(timer);
      isLaravelReachable = res.ok;
      return isLaravelReachable;
    } catch {
      isLaravelReachable = false;
      return false;
    }
  }

  return new Promise<boolean>((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(200);

    socket.on('connect', () => {
      isLaravelReachable = true;
      socket.destroy();
      resolve(true);
    });

    socket.on('error', () => {
      isLaravelReachable = false;
      socket.destroy();
      resolve(false);
    });

    socket.on('timeout', () => {
      isLaravelReachable = false;
      socket.destroy();
      resolve(false);
    });

    try {
      socket.connect(8000, '127.0.0.1');
    } catch {
      isLaravelReachable = false;
      resolve(false);
    }
  });
}


export function getLaravelApiBase() {
  return LARAVEL_API;
}

export function getInMemoryOrders() {
  return inMemoryOrders;
}

export function addInMemoryOrder(order: any) {
  inMemoryOrders = [order, ...inMemoryOrders];
  return order;
}

export function updateInMemoryOrderStatus(id: number | string, updates: any) {
  inMemoryOrders = inMemoryOrders.map((o) => {
    if (String(o.id) === String(id) || o.order_number === String(id)) {
      return {
        ...o,
        ...updates,
        updated_at: new Date().toISOString(),
      };
    }
    return o;
  });
  return inMemoryOrders.find(
    (o) => String(o.id) === String(id) || o.order_number === String(id)
  );
}

// In-memory shifts storage
let inMemoryShifts: any[] = [];

export function getInMemoryShifts() {
  return inMemoryShifts;
}

export function addInMemoryShift(shift: any) {
  inMemoryShifts = [shift, ...inMemoryShifts.filter((s) => s.id !== shift.id)];
  return shift;
}

export function deleteInMemoryShift(id: string | number) {
  inMemoryShifts = inMemoryShifts.filter((s) => String(s.id) !== String(id));
}

export function deleteInMemoryShiftsByEmployee(employeeId: string | number) {
  inMemoryShifts = inMemoryShifts.filter((s) => String(s.employee_id) !== String(employeeId));
}

export function clearInMemoryShifts() {
  inMemoryShifts = [];
}

