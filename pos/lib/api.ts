// Centralized API client for POS Cashier Terminal
// Connects to central Laravel API at http://127.0.0.1:8000/api
import { fetcher, postFetcher, patchFetcher } from './fetcher';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  '/api';


export interface Category {
  id: number;
  name: string;
  station?: string | null;
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CuisineStyle {
  id: number;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface Inventory {
  id: number;
  product_id: number;
  quantity_in_stock: number;
  reorder_level: number;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number | string;
  old_price?: number | string;
  units_sold?: number;
  is_available?: boolean;
  description?: string | null;
  image_url?: string | null;
  category_id?: number | null;
  category?: Category | null;
  cuisine_style_id?: number | null;
  cuisine_style?: CuisineStyle | null;
  dietary_type?: 'veg' | 'non-veg' | 'egg';
  badge?: 'Trending' | 'Must Try' | null;
  portion?: string;
  inventory?: Inventory | null;
  created_at?: string;
  updated_at?: string;
}

export interface OrderItemPayload {
  product_id: number;
  quantity: number;
  unit_price: number;
}

export interface CreateOrderPayload {
  table_number?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  delivery_address?: string;
  notes?: string;
  subtotal: number;
  tax: number;
  discount?: number;
  delivery_fee?: number;
  grand_total: number;
  payment_method: 'Cash' | 'Card' | 'Online' | string;
  status?: string;
  items: OrderItemPayload[];
}

export interface ApiOrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number | string;
  product?: Product;
  created_at?: string;
  updated_at?: string;
}

export interface Order {
  id: number;
  order_number: string;
  order_type?: string | null;
  table_number?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  delivery_address?: string | null;
  delivery_notes?: string | null;
  delivery_fee?: number | string;
  assigned_rider_id?: number | null;
  rider_name?: string | null;
  delivery_status?: string | null;
  notes?: string | null;
  subtotal: number | string;
  tax: number | string;
  discount?: number | string;
  grand_total: number | string;
  payment_method: string;
  status: string;
  order_items?: ApiOrderItem[];
  created_at: string;
  updated_at?: string;
}

export interface OrderResponse {
  message: string;
  order: Order;
}

export function getAuthHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('auth_token') || localStorage.getItem('token')
      : null;
  return {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorMsg = `API Request failed with status ${response.status}`;
      try {
        const errJson = await response.json();
        if (errJson.message) errorMsg = errJson.message;
        else if (errJson.errors) {
          errorMsg = Object.values(errJson.errors).flat().join(', ');
        }
      } catch {
        // ignore
      }
      throw new Error(errorMsg);
    }

    return response.json();
  } catch (err: any) {
    if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('ERR_CONNECTION'))) {
      console.warn(`[API] Server offline at ${API_BASE}. Endpoint ${endpoint} is currently unreachable.`);
    }
    throw err;
  }
}

/**
 * Helper to identify raw ingredients that must never be shown on POS terminal
 */
export function isRawIngredient(p: any): boolean {
  if (!p) return false;
  if (p.is_raw_ingredient === true || p.type === 'raw_ingredient' || p.is_raw === true) return true;
  const sku = (p.sku || '').toUpperCase();
  if (sku.startsWith('RAW-') || sku.startsWith('ING-') || sku.startsWith('INV-')) return true;
  const cat = (p.category?.name || p.category_name || '').toLowerCase();
  if (cat.includes('raw ingredient') || cat.includes('raw material') || cat === 'inventory') return true;
  const name = (p.name || '').toLowerCase();
  if (name.startsWith('raw ') || name.includes('(raw ingredient)')) return true;
  return false;
}

/**
 * Fetch all products / dishes from central backend API
 * Filters out raw ingredients so only sellable recipes/dishes appear on the POS terminal
 */
export async function fetchProducts(): Promise<Product[]> {
  const data = await fetcher<Product[]>('/products');
  return (data || []).filter((p) => !isRawIngredient(p));
}

/**
 * Fetch all categories from central backend API
 */
export async function fetchCategories(): Promise<Category[]> {
  return await fetcher<Category[]>('/categories');
}

/**
 * Fetch all orders from central backend API
 */
export async function fetchOrders(): Promise<Order[]> {
  return await fetcher<Order[]>('/orders');
}

/**
 * Submit checkout order to backend (POST /api/orders)
 */
export async function createOrder(data: CreateOrderPayload): Promise<OrderResponse> {
  return await postFetcher<OrderResponse>('/orders', data);
}

export interface RestaurantSettings {
  tax_rate?: number;
  currency?: string;
  currency_symbol?: string;
  restaurant_name?: string;
  name?: string;
  logo?: string;
  logo_url?: string;
  favicon?: string;
  favicon_url?: string;
  tagline?: string;
  address?: string;
  phone?: string;
}

/**
 * Fetch restaurant settings (restaurant name, logo, tax rate, currency, etc. configured by Admin)
 */
export async function fetchSettings(): Promise<RestaurantSettings> {
  return await fetcher<RestaurantSettings>('/settings');
}

/**
 * Update restaurant settings in backend API (PATCH /api/settings or POST /api/settings)
 */
export async function updateSettings(data: Partial<RestaurantSettings>): Promise<RestaurantSettings> {
  try {
    return await patchFetcher<RestaurantSettings>('/settings', data);
  } catch {
    return data as RestaurantSettings;
  }
}

export interface UpdateOrderStatusPayload {
  status: string;
  payment_method?: string;
  discount?: number;
  grand_total?: number;
  notes?: string;
}

/**
 * Update order status and settlement details in backend API (PATCH /api/orders/{id}/status)
 */
export async function updateOrderStatus(
  orderId: number,
  data: UpdateOrderStatusPayload
): Promise<OrderResponse> {
  return await patchFetcher<OrderResponse>(`/orders/${orderId}/status`, data);
}

export interface EmployeeProfile {
  id: number | string;
  name: string;
  email?: string | null;
  phone?: string | null;
  role?: string | null;
  department?: string | null;
  shift_timing?: string | null;
  status?: string | null;
  employee_code?: string | null;
  hourly_rate?: number | string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ShiftRecord {
  id: number | string;
  employee_id: number | string;
  clock_in: string;
  clock_out?: string | null;
  total_hours?: number | null;
  status: string;
  employee?: EmployeeProfile;
}

export async function fetchEmployeeProfile(id: string | number): Promise<EmployeeProfile> {
  return await fetcher<EmployeeProfile>(`/employees/${id}`);
}

export async function fetchAllEmployees(): Promise<EmployeeProfile[]> {
  return await fetcher<EmployeeProfile[]>('/employees');
}

export async function updateEmployeePassword(id: string | number, password: string): Promise<EmployeeProfile> {
  return await patchFetcher<EmployeeProfile>(`/employees/${id}`, { password });
}

export async function clockInShift(
  employeeId: string | number,
  extra?: { email?: string; name?: string; role?: string }
): Promise<ShiftRecord> {
  return await postFetcher<ShiftRecord>('/shifts/clock-in', {
    employee_id: employeeId,
    user_id: employeeId,
    cashier_email: extra?.email,
    cashier_name: extra?.name,
    role: extra?.role,
  });
}

export async function clockOutShift(
  employeeId?: string | number,
  shiftId?: string | number,
  extra?: { email?: string; name?: string; role?: string; duration_minutes?: number }
): Promise<ShiftRecord> {
  return await postFetcher<ShiftRecord>('/shifts/clock-out', {
    employee_id: employeeId,
    user_id: employeeId,
    shift_id: shiftId,
    cashier_email: extra?.email,
    cashier_name: extra?.name,
    duration_minutes: extra?.duration_minutes,
  });
}

export async function fetchShifts(): Promise<ShiftRecord[]> {
  return await fetcher<ShiftRecord[]>('/shifts');
}

export const posApi = {
  fetchProducts,
  fetchCategories,
  createOrder,
  fetchOrders,
  fetchSettings,
  updateSettings,
  fetchEmployeeProfile,
  fetchAllEmployees,
  updateEmployeePassword,
  clockInShift,
  clockOutShift,
  fetchShifts,
  getProducts: fetchProducts,
  getCategories: fetchCategories,
  getOrders: fetchOrders,
  getSettings: fetchSettings,
  updateOrderStatus,
};

export default posApi;
