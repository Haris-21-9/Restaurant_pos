import { BrandSettings, OrderTicketType, StaffMember, ManagerProfile } from './types';

/**
 * Clean default brand settings for Manager portal
 * Dynamic brand settings are loaded from /api/settings or Supabase
 */
export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  restaurant_name: 'Restaurant',
  app_name: 'Restaurant',
  pos_brand_name: 'POS',
  kitchen_brand_name: 'Kitchen',
  manager_brand_name: 'Manager',
  manager_logo: '/favicon.ico',
  logo_url: '/favicon.ico',
  favicon_url: '/favicon.ico',
  app_favicon: '/favicon.ico',
  tagline: '',
  theme_color: '#0284c7',
  table_count: 0,
  currency: 'Rs.',
  currency_symbol: 'Rs.',
};

/**
 * Initial orders collection - initialized empty (no mock or hardcoded orders)
 * Real orders are fetched live from Supabase or the backend API
 */
export const INITIAL_ORDERS: OrderTicketType[] = [];

/**
 * Active staff members collection - initialized empty (no dummy staff)
 * Real staff roster is fetched dynamically from Supabase or the backend API
 */
export const ACTIVE_STAFF: StaffMember[] = [];

export const CURRENT_MANAGER: ManagerProfile = {
  id: 13,
  name: 'Asad',
  role: 'Store Manager',
  employeeCode: 'EMP-PQ809',
  email: 'asad@gmail.com',
  phone: '+92 300 2312122',
  department: 'Front Desk',
  shiftTiming: 'Morning (09:00 AM - 05:00 PM)',
  status: 'Active',
  password: 'password123',
  avatar: '',
  isOnline: true,
  shiftDuration: 'Active Shift',
  accessLevel: 'OperationsLead',
  activeAlertsCount: 0,
};
