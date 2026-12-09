'use client';

import React, { createContext, useContext, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { mutate } from 'swr';
import {
  Product,
  fetchOrders,
  Order,
  fetchSettings,
  updateSettings,
  RestaurantSettings,
  fetchAllEmployees,
  fetchEmployeeProfile,
  clockInShift,
  clockOutShift,
  fetchShifts,
  updateEmployeePassword,
  EmployeeProfile,
  ShiftRecord,
} from '@/lib/api';
import { ReceiptData, ReceiptConfig, DEFAULT_RECEIPT_CONFIG } from '@/components/ThermalReceipt';
import {
  getStoredBrandSettings,
  updateBrowserFavicon,
  updateBrowserTitle,
  broadcastBrandSettings,
  resolveBrandAssetUrl,
} from '@/utils/brandSync';
import { PosNotification } from '@/src/lib/notifications';
import { useSafePromotions } from './PromotionsContext';
import { toast } from 'sonner';

export type { PosNotification };

export interface CartItem {
  product: Product;
  quantity: number;
  itemNotes?: string;
  isPromoDiscounted?: boolean;
  promoOriginalPrice?: number;
  promoDiscountAmount?: number;
  promoCode?: string;
  isPromoReward?: boolean;
  promoTriggerProductId?: number;
  promoName?: string;
}

export type OrderType = 'dine-in' | 'takeaway' | 'delivery' | 'table';
export type PaymentMethod = 'Cash' | 'Card' | 'Online';
export type SidebarTab = 'home' | 'orders' | 'analytics' | 'settings';
export type NavbarTab = 'pos' | 'orders' | 'kitchen' | 'reservation' | 'table' | 'notifications' | 'settings' | 'profile';
export type DietaryFilter = 'all' | 'veg' | 'non-veg' | 'egg';
export type ThemeMode = 'dark' | 'light';
export type OrderChannel = 'Direct POS' | 'Foodpanda' | 'Careem' | 'WhatsApp';

export interface CashierOrderItem {
  id?: number;
  product_id?: number;
  name: string;
  quantity: number;
  price: number;
  itemNotes?: string;
}

export interface CashierOrderRecord {
  id: string | number;
  order_number: string;
  cashier_name: string;
  table_number: string;
  customer_name: string;
  customer_phone?: string;
  order_type: OrderType | string;
  payment_method: string;
  subtotal: number;
  tax: number;
  discount?: number;
  grand_total: number;
  status: 'Placed' | 'In Kitchen' | 'Ready' | 'Completed' | 'Cancelled' | string;
  created_at: string;
  items: CashierOrderItem[];
  notes?: string;
}

export interface HeldOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  tableNumber: string;
  customerName: string;
  cart: CartItem[];
  orderType: OrderType;
  orderChannel: OrderChannel;
  grandTotal: number;
}

interface CartContextType {
  cart: CartItem[];
  setCart: (items: CartItem[]) => void;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, delta: number) => void;
  setQuantity: (productId: number, quantity: number) => void;
  updateItemNotes: (productId: number, notes: string) => void;
  clearCart: () => void;
  
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;

  orderChannel: OrderChannel;
  setOrderChannel: (channel: OrderChannel) => void;

  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  
  tableNumber: string;
  setTableNumber: (table: string) => void;
  
  customerName: string;
  setCustomerName: (name: string) => void;
  
  customerPhone: string;
  setCustomerPhone: (phone: string) => void;

  waiter: string;
  setWaiter: (w: string) => void;

  dietaryFilter: DietaryFilter;
  setDietaryFilter: (d: DietaryFilter) => void;

  activeNavbarTab: NavbarTab;
  setActiveNavbarTab: (t: NavbarTab) => void;

  activeRecentOrderFilter: 'all' | 'dine-in' | 'takeaway' | 'delivery' | 'table' | 'ready' | 'completed';
  setActiveRecentOrderFilter: (f: 'all' | 'dine-in' | 'takeaway' | 'delivery' | 'table' | 'ready' | 'completed') => void;

  activeOrderNumber: string;
  setActiveOrderNumber: (num: string) => void;
  isDraftTicket: boolean;
  setIsDraftTicket: (v: boolean) => void;
  refreshNextReceiptNumber: () => Promise<void>;
  generateNextOrderNumber: () => string;
  syncWithRemoteOrderMax: (remoteOrders: any[]) => void;

  currencySymbol: string;
  setCurrencySymbol: (c: string) => void;
  
  notes: string;
  setNotes: (notes: string) => void;
  
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  
  selectedCategory: number | 'all';
  setSelectedCategory: (catId: number | 'all') => void;
  
  activeTab: SidebarTab;
  setActiveTab: (tab: SidebarTab) => void;

  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;

  // Sliding adjustable ticket pane state
  ticketWidth: number;
  setTicketWidth: (w: number) => void;
  isTicketCollapsed: boolean;
  setIsTicketCollapsed: (b: boolean) => void;

  // Sliding discount & pricing adjustments
  discountPercent: number;
  setDiscountPercent: (p: number) => void;
  discountAmount: number;
  activeCouponCode: string;
  appliedPromoName: string;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;

  // Order hold & recall
  heldOrders: HeldOrder[];
  holdCurrentOrder: () => void;
  recallHeldOrder: (id: string) => void;
  deleteHeldOrder: (id: string) => void;

  // Sound cues
  soundEnabled: boolean;
  toggleSound: () => void;
  playBeep: (type?: 'add' | 'remove' | 'checkout' | 'hold') => void;
  
  subtotal: number;
  tax: number;
  grandTotal: number;
  totalItems: number;
  
  completedOrder: any | null;
  setCompletedOrder: (order: any | null) => void;

  cashierName: string;
  setCashierName: (name: string) => void;
  cashierRole: string;
  setCashierRole: (role: string) => void;
  cashierEmail: string;
  setCashierEmail: (email: string) => void;
  cashierPhone: string;
  setCashierPhone: (phone: string) => void;
  cashierDepartment: string;
  setCashierDepartment: (dept: string) => void;
  cashierShiftTiming: string;
  setCashierShiftTiming: (timing: string) => void;
  cashierCode: string;
  setCashierCode: (code: string) => void;
  cashierHourlyRate: number | string;
  setCashierHourlyRate: (rate: number | string) => void;
  cashierId: string;
  setCashierId: (id: string) => void;
  switchCashier: (name: string, role: string, email?: string) => void;
  shiftClockIn: string;
  activeShiftId: number | string | null;
  shiftDuration: string;
  cashierPastShifts: any[];
  endShiftAndLogout: () => Promise<void>;
  refreshCashierProfileFromApi: (explicitId?: string, explicitEmail?: string, explicitName?: string) => Promise<void>;
  syncCashierOrdersFromApi: (targetId?: string, targetEmail?: string, targetName?: string) => Promise<void>;
  syncCashierShiftsFromApi: (targetId?: string, targetEmail?: string, targetName?: string) => Promise<void>;
  deleteCashierShift: (shiftId: string | number) => Promise<void>;
  clearAllCashierShifts: () => Promise<void>;
  updateMyPassword: (newPass: string) => Promise<boolean>;
  cashierAvatar: string;
  setCashierAvatar: (url: string) => void;
  cashierInitials: string;
  terminalId: string;
  setTerminalId: (id: string) => void;
  taxRate: number;
  setTaxRate: (rate: number) => void;
  receiptPrinterConnected: boolean;
  setReceiptPrinterConnected: (c: boolean) => void;
  cashDrawerConnected: boolean;
  setCashDrawerConnected: (c: boolean) => void;

  // Cashier Shift Order & Invoice History
  cashierOrders: CashierOrderRecord[];
  recordCashierOrder: (order: Partial<CashierOrderRecord> & { order_number: string }) => void;
  clearCashierHistory: () => void;

  // Thermal Receipt Generator & Hardware Configuration
  receiptConfig: ReceiptConfig;
  updateReceiptConfig: (updates: Partial<ReceiptConfig>) => void;
  activeReceiptData: ReceiptData | null;
  isReceiptModalOpen: boolean;
  shouldAutoPrint: boolean;
  openReceiptModal: (data: ReceiptData, autoPrint?: boolean) => void;
  closeReceiptModal: () => void;
  printReceiptDirect: (data: ReceiptData) => void;
  autoPrintReceiptOnCheckout: boolean;
  setAutoPrintReceiptOnCheckout: (v: boolean) => void;

  // Cashier Logout Confirmation Modal
  isLogoutModalOpen: boolean;
  openLogoutModal: () => void;
  closeLogoutModal: () => void;

  // Restaurant Identity & Global Brand Configuration
  restaurantName: string;
  setRestaurantName: (name: string) => void;
  restaurantLogo: string;
  setRestaurantLogo: (logo: string) => void;
  updateRestaurantSettings: (settings: Partial<RestaurantSettings>) => Promise<void>;

  // Terminal Notifications & Realtime Alerts
  notifications: PosNotification[];
  unreadNotificationsCount: number;
  addNotification: (notification: Omit<PosNotification, 'id' | 'time'> & { id?: string; time?: string }) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  toggleNotificationRead: (id: string) => void;
  dismissNotification: (id: string) => void;
  clearAllNotifications: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Web Audio API synthesizer for instant tactile sound effects
function playWebAudio(type: 'add' | 'remove' | 'checkout' | 'hold') {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'add') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08); // A5
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === 'remove') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.09);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.09);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } else if (type === 'checkout') {
      // Pleasant dual chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); // G5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else if (type === 'hold') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, ctx.currentTime);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    }
  } catch {
    // ignore
  }
}

const DEFAULT_CASHIER_ORDERS: CashierOrderRecord[] = [];

const DEFAULT_INITIAL_NOTIFICATIONS: PosNotification[] = [];

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartHydrated, setIsCartHydrated] = useState<boolean>(false);
  const isLoggingOutRef = useRef<boolean>(false);
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [orderChannel, setOrderChannel] = useState<OrderChannel>('Direct POS');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [tableNumber, setTableNumber] = useState<string>('Table 01');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
  const [activeTab, setActiveTab] = useState<SidebarTab>('home');
  const [completedOrder, setCompletedOrder] = useState<any | null>(null);
  const [theme, setThemeState] = useState<ThemeMode>('light');

  // DreamsPOS specific states
  const [waiter, setWaiter] = useState<string>('Staff');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('all');
  const [activeNavbarTab, setActiveNavbarTab] = useState<NavbarTab>('pos');
  const [activeRecentOrderFilter, setActiveRecentOrderFilter] = useState<'all' | 'dine-in' | 'takeaway' | 'delivery' | 'table' | 'ready' | 'completed'>('all');
  const formatOrderSeq = (n: number) => '#ORD-' + String(n).padStart(4, '0');
  const [currentOrderSeq, setCurrentOrderSeq] = useState<number>(1);
  const [activeOrderNumber, setActiveOrderNumber] = useState<string>('#ORD-0001');
  const [isDraftTicket, setIsDraftTicket] = useState<boolean>(false);
  const [currencySymbol, setCurrencySymbol] = useState<string>('$');

  // Centralized live atomic receipt number fetcher from database sequence
  const refreshNextReceiptNumber = useCallback(async () => {
    try {
      const res = await fetch('/api/orders/next-receipt');
      if (res.ok) {
        const data = await res.json();
        if (data.next_receipt_number) {
          setActiveOrderNumber(data.next_receipt_number);
          const match = data.next_receipt_number.match(/(\d+)/);
          if (match && match[1]) {
            const parsed = parseInt(match[1], 10);
            if (!isNaN(parsed)) setCurrentOrderSeq(parsed);
          }
        }
      }
    } catch {
      // Fallback
    }
  }, []);

  // Fetch initial next atomic sequence on mount & listen for real-time broadcasts
  useEffect(() => {
    refreshNextReceiptNumber();

    const handleOrderInserted = () => {
      // When any cashier across any terminal places an order, update live preview immediately
      refreshNextReceiptNumber();
    };

    window.addEventListener('pos_order_inserted', handleOrderInserted);
    window.addEventListener('focus', refreshNextReceiptNumber);

    return () => {
      window.removeEventListener('pos_order_inserted', handleOrderInserted);
      window.removeEventListener('focus', refreshNextReceiptNumber);
    };
  }, [refreshNextReceiptNumber]);

  const generateNextOrderNumber = () => {
    const next = (currentOrderSeq || 1) + 1;
    setCurrentOrderSeq(next);
    const formatted = formatOrderSeq(next);
    setActiveOrderNumber(formatted);
    refreshNextReceiptNumber();
    return formatted;
  };

  const syncWithRemoteOrderMax = (remoteOrders: any[]) => {
    if (!Array.isArray(remoteOrders) || remoteOrders.length === 0) return;
    let max = currentOrderSeq;
    for (const o of remoteOrders) {
      const numStr = (o.receipt_number || o.order_number || o.id || '').toString().replace(/\D/g, '');
      const parsed = parseInt(numStr, 10);
      if (!isNaN(parsed) && parsed >= max) {
        max = parsed + 1;
      }
    }
    if (max > currentOrderSeq) {
      setCurrentOrderSeq(max);
      const formatted = formatOrderSeq(max);
      setActiveOrderNumber(formatted);
    }
  };

  // Cashier Shift Order Ledger State (Default is clean empty array)
  const [cashierOrders, setCashierOrders] = useState<CashierOrderRecord[]>([]);

  // Sliding adjustable panel state (Cashier can adjust width between 280px and 750px)
  const [ticketWidth, setTicketWidthState] = useState<number>(390);
  const [isTicketCollapsed, setIsTicketCollapsed] = useState<boolean>(false);

  // Discount slider (0% to 50%)
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [activeCouponCode, setActiveCouponCode] = useState<string>('');
  const [appliedPromoName, setAppliedPromoName] = useState<string>('');
  const promoContext = useSafePromotions();

  // Held (Parked) orders
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);

  // Sound cues toggle
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Cashier & Terminal Configuration
  const [cashierName, setCashierNameState] = useState<string>('Cashier');
  const [cashierRole, setCashierRoleState] = useState<string>('Cashier');
  const [cashierEmail, setCashierEmailState] = useState<string>('');
  const [cashierId, setCashierIdState] = useState<string>('');
  const [cashierPhone, setCashierPhoneState] = useState<string>('');
  const [cashierDepartment, setCashierDepartmentState] = useState<string>('Front Desk / POS');
  const [cashierShiftTiming, setCashierShiftTimingState] = useState<string>('Standard Shift');
  const [cashierCode, setCashierCodeState] = useState<string>('EMP-001');
  const [cashierHourlyRate, setCashierHourlyRateState] = useState<number | string>(250);
  const [shiftClockIn, setShiftClockIn] = useState<string>('');
  const [activeShiftId, setActiveShiftId] = useState<number | string | null>(null);
  const [shiftDuration, setShiftDuration] = useState<string>('Active');
  const [cashierPastShifts, setCashierPastShifts] = useState<any[]>([]);

  const setCashierName = (name: string) => {
    setCashierNameState(name);
    try {
      localStorage.setItem('pos_current_cashier', name);
    } catch {}
  };

  const setCashierRole = (role: string) => {
    setCashierRoleState(role);
    try {
      localStorage.setItem('pos_current_role', role);
    } catch {}
  };

  const setCashierEmail = (email: string) => {
    setCashierEmailState(email);
    try {
      localStorage.setItem('pos_current_email', email);
    } catch {}
  };

  const setCashierPhone = (phone: string) => {
    setCashierPhoneState(phone);
    try {
      localStorage.setItem('pos_current_phone', phone);
    } catch {}
  };

  const setCashierDepartment = (dept: string) => {
    setCashierDepartmentState(dept);
    try {
      localStorage.setItem('pos_current_department', dept);
    } catch {}
  };

  const setCashierShiftTiming = (timing: string) => {
    setCashierShiftTimingState(timing);
    try {
      localStorage.setItem('pos_current_shift_timing', timing);
    } catch {}
  };

  const setCashierCode = (code: string) => {
    setCashierCodeState(code);
    try {
      localStorage.setItem('pos_current_code', code);
    } catch {}
  };

  const setCashierHourlyRate = (rate: number | string) => {
    setCashierHourlyRateState(rate);
    try {
      localStorage.setItem('pos_current_hourly_rate', String(rate));
    } catch {}
  };

  const setCashierId = (id: string) => {
    setCashierIdState(id);
    try {
      localStorage.setItem('pos_current_cashier_id', id);
    } catch {}
  };

  const updateMyPassword = async (newPass: string): Promise<boolean> => {
    try {
      if (!cashierId) return false;
      await updateEmployeePassword(cashierId, newPass);
      return true;
    } catch (err) {
      console.error('Failed to update password:', err);
      return false;
    }
  };

  const refreshCashierProfileFromApi = async (explicitId?: string, explicitEmail?: string, explicitName?: string) => {
    try {
      const employees = await fetchAllEmployees();
      if (Array.isArray(employees) && employees.length > 0) {
        const currentId = explicitId || cashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier_id') : '') || '';
        const currentEmail = (explicitEmail || cashierEmail || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') : '') || '').toLowerCase().trim();
        const currentName = (explicitName || cashierName || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') : '') || '').toLowerCase().trim();
        const emailPrefix = currentEmail.split('@')[0];
        const strippedPrefix = emailPrefix.replace(/[aeiou]/g, '');

        const matched = employees.find((e) => {
          const empId = String(e.id);
          const empEmail = (e.email || '').toLowerCase().trim();
          const empPrefix = empEmail.split('@')[0];
          const strippedEmpPrefix = empPrefix.replace(/[aeiou]/g, '');
          const empName = (e.name || '').toLowerCase().trim();
          const empCode = (e.employee_code || '').toLowerCase().trim();

          // 1. Exact email match (highest priority, unambiguous)
          if (currentEmail && empEmail && empEmail === currentEmail) return true;
          // 2. Email prefix match
          if (emailPrefix && empPrefix && (empPrefix === emailPrefix || strippedPrefix === strippedEmpPrefix)) return true;
          // 3. Name match if not generic 'cashier'
          if (currentName && currentName !== 'cashier' && currentName !== 'admin' && empName && (empName === currentName || empName.includes(currentName) || currentName.includes(empName))) return true;
          // 4. Employee code match
          if (currentId && empCode && empCode === String(currentId).toLowerCase()) return true;
          // 5. Direct ID match only if explicit ID passed or non-default
          if (currentId && currentId !== '1' && empId === String(currentId)) return true;
          // 6. Direct ID match for 1 only if email/name also leans towards employee 1
          if (currentId === '1' && empId === '1' && (!currentEmail || currentEmail.includes('haris'))) return true;

          return false;
        });

        if (matched) {
          const authoritativeId = currentId || String(matched.id);
          setCashierNameState(matched.name);
          setCashierRoleState(matched.role || 'Cashier');
          setCashierEmailState(currentEmail || matched.email || '');
          if (matched.phone) setCashierPhoneState(matched.phone);
          if (matched.department) setCashierDepartmentState(matched.department);
          if (matched.shift_timing) setCashierShiftTimingState(matched.shift_timing);
          if (matched.employee_code) setCashierCodeState(matched.employee_code);
          if (matched.hourly_rate) setCashierHourlyRateState(matched.hourly_rate);
          setCashierIdState(authoritativeId);

          try {
            localStorage.setItem('pos_current_cashier', matched.name);
            localStorage.setItem('pos_current_role', matched.role || 'Cashier');
            localStorage.setItem('pos_current_email', currentEmail || matched.email || '');
            if (matched.phone) localStorage.setItem('pos_current_phone', matched.phone);
            if (matched.department) localStorage.setItem('pos_current_department', matched.department);
            if (matched.shift_timing) localStorage.setItem('pos_current_shift_timing', matched.shift_timing);
            if (matched.employee_code) localStorage.setItem('pos_current_code', matched.employee_code);
            localStorage.setItem('pos_current_cashier_id', authoritativeId);
            localStorage.setItem('pos_active_cashier_name', matched.name);
            localStorage.setItem('pos_active_cashier_id', authoritativeId);
          } catch {}

          // Synchronize this matched cashier's real orders and past shifts
          await syncCashierOrdersFromApi(authoritativeId, (currentEmail || matched.email) || undefined, matched.name);
          await syncCashierShiftsFromApi(authoritativeId, (currentEmail || matched.email) || undefined, matched.name);
        } else if (currentEmail) {
          // If no predefined database match found, retain logged in email and derive name
          setCashierEmailState(currentEmail);
          const resolvedName = currentName && currentName !== 'cashier'
            ? currentName
            : emailPrefix
            ? emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1)
            : 'Cashier';
          setCashierNameState(resolvedName);
          const fallbackUid = currentId || emailPrefix || '1';
          setCashierIdState(fallbackUid);

          try {
            localStorage.setItem('pos_current_cashier', resolvedName);
            localStorage.setItem('pos_active_cashier_name', resolvedName);
            localStorage.setItem('pos_current_cashier_id', fallbackUid);
            localStorage.setItem('pos_active_cashier_id', fallbackUid);
          } catch {}

          await syncCashierOrdersFromApi(fallbackUid, currentEmail, resolvedName);
          await syncCashierShiftsFromApi(fallbackUid, currentEmail, resolvedName);
        }
      }
    } catch (err) {
      console.warn('[CartContext] Could not refresh cashier profile from API:', err);
    }
  };

  /**
   * Fetches real live orders scoped strictly to this cashier from the backend API,
   * merged with locally placed shift orders under pos_orders_user_${activeId}.
   */
  const syncCashierOrdersFromApi = async (targetId?: string, targetEmail?: string, targetName?: string) => {
    try {
      const activeId = targetId || cashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier_id') : '') || '1';
      const activeEmail = (targetEmail || cashierEmail || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') : '') || '').toLowerCase().trim();
      const activeName = (targetName || cashierName || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') : '') || '').toLowerCase().trim();

      // Purge any legacy un-isolated mock order storage
      if (typeof window !== 'undefined') {
        localStorage.removeItem('pos_cashier_order_history');
      }

      // 1. Retrieve local active shift orders for this cashier
      let localOrders: CashierOrderRecord[] = [];
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem(`pos_orders_user_${activeId}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              localOrders = parsed;
            }
          }
        } catch {}
      }

      // 2. Fetch real orders from API
      const orders = await fetchOrders().catch(() => []);
      let mappedApiOrders: CashierOrderRecord[] = [];

      if (Array.isArray(orders)) {
        // Strictly filter to orders created by or assigned to this signed-in cashier
        const cashierApiOrders = orders.filter((o: any) => {
          const oCashierId = o.cashier_id !== undefined && o.cashier_id !== null ? String(o.cashier_id) : '';
          const oNotes = (o.notes || '').toLowerCase();
          const oCashierName = (o.cashier_name || '').toLowerCase().trim();

          // 1. Direct ID match
          if (activeId && oCashierId && oCashierId === String(activeId)) return true;
          // 2. Exact cashier name in order.cashier_name
          if (activeName && activeName !== 'cashier' && oCashierName && (oCashierName === activeName || oCashierName.includes(activeName) || activeName.includes(oCashierName))) return true;
          // 3. Cashier tag in notes (e.g. "[Cashier: Haris Javed]")
          if (activeName && activeName !== 'cashier' && (oNotes.includes(`cashier: ${activeName}`) || oNotes.includes(activeName))) return true;
          // 4. Cashier email in notes
          if (activeEmail && oNotes.includes(activeEmail)) return true;

          return false;
        });

        mappedApiOrders = cashierApiOrders.map((o: Order) => ({
          id: o.id,
          order_number: o.order_number,
          cashier_name: (o as any).cashier_name || targetName || cashierName || 'Cashier',
          table_number: o.table_number || 'Dine In',
          customer_name: o.customer_name || 'Walk-in Guest',
          customer_phone: o.customer_phone || undefined,
          order_type: (o as any).order_channel || 'dine-in',
          payment_method: o.payment_method || 'Cash',
          subtotal: Number(o.subtotal) || 0,
          tax: Number(o.tax) || 0,
          discount: Number(o.discount) || 0,
          grand_total: Number(o.grand_total) || 0,
          status: o.status || 'Pending',
          created_at: o.created_at || new Date().toISOString(),
          items: (o.order_items || []).map((it) => ({
            id: it.id,
            product_id: it.product_id,
            name: it.product?.name || `Item #${it.product_id}`,
            quantity: it.quantity,
            price: Number(it.unit_price) || 0,
          })),
          notes: o.notes || undefined,
        }));
      }

      // 3. Merge local shift orders and API orders (deduplicating by order_number)
      const mergedMap = new Map<string, CashierOrderRecord>();

      // Put API orders first
      mappedApiOrders.forEach((o) => {
        mergedMap.set(o.order_number, o);
      });

      // Overlay local shift orders
      localOrders.forEach((o) => {
        if (!mergedMap.has(o.order_number)) {
          mergedMap.set(o.order_number, o);
        } else {
          const existing = mergedMap.get(o.order_number)!;
          mergedMap.set(o.order_number, { ...existing, ...o });
        }
      });

      const mergedList = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );

      setCashierOrders(mergedList);
      if (typeof window !== 'undefined') {
        localStorage.setItem(`pos_orders_user_${activeId}`, JSON.stringify(mergedList));
      }
    } catch (err) {
      console.warn('[CartContext] Could not sync cashier orders from API:', err);
    }
  };

  /**
   * Fetches completed shifts scoped strictly to this cashier from API and merges with
   * locally stored shift records under pos_shifts_user_${activeId}.
   */
  const syncCashierShiftsFromApi = async (targetId?: string, targetEmail?: string, targetName?: string) => {
    try {
      const activeId = targetId || cashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier_id') : '') || '1';
      const activeEmail = (targetEmail || cashierEmail || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_email') : '') || '').toLowerCase().trim();
      const activeName = (targetName || cashierName || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier') : '') || '').toLowerCase().trim();

      // 1. Retrieve local completed shifts stored for this cashier ID
      let localShifts: any[] = [];
      if (typeof window !== 'undefined') {
        try {
          const raw = localStorage.getItem(`pos_shifts_user_${activeId}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              localShifts = parsed.filter((s: any) => {
                // Security filter: ensure shift belongs to this cashier
                if (s.employee_id && String(s.employee_id) !== String(activeId)) return false;
                if (s.cashier_email && activeEmail && s.cashier_email.toLowerCase() !== activeEmail) return false;
                // Delete / purge test shifts where cashier did not do real work
                if (Number(s.revenue) === 73619 || Number(s.revenue) === 11517.7 || String(s.revenue) === '73619.00' || String(s.revenue) === '11517.70') return false;
                if (Number(s.total_hours) <= 0.05 && (!s.orders_count || Number(s.orders_count) === 0)) return false;
                return true;
              });
            }
          }
        } catch {}
      }

      // 2. Fetch completed shifts from API
      const apiShifts = await fetchShifts().catch(() => []);
      let mappedApiShifts: any[] = [];

      if (Array.isArray(apiShifts)) {
        const matching = apiShifts.filter((s: any) => {
          const sEmpId = s.employee_id !== undefined && s.employee_id !== null ? String(s.employee_id) : '';
          const sEmail = (s.employee?.email || s.cashier_email || '').toLowerCase().trim();
          const sName = (s.employee?.name || s.cashier_name || '').toLowerCase().trim();

          if (activeId && sEmpId && sEmpId === String(activeId)) return true;
          if (activeEmail && sEmail && sEmail === activeEmail) return true;
          if (activeName && activeName !== 'cashier' && sName && (sName === activeName || sName.includes(activeName))) return true;
          return false;
        }).filter((s: any) => {
          if (Number(s.revenue) === 73619 || Number(s.revenue) === 11517.7 || String(s.revenue) === '73619.00' || String(s.revenue) === '11517.70') return false;
          return true;
        });

        mappedApiShifts = matching.map((s: any, idx: number) => ({
          id: s.id || `shift-${idx + 1}`,
          employee_id: s.employee_id || activeId,
          cashier_name: s.cashier_name || s.employee?.name || targetName || cashierName,
          cashier_email: s.cashier_email || s.employee?.email || activeEmail,
          clock_in: s.clock_in,
          clock_out: s.clock_out,
          total_hours: s.total_hours || (s.duration ? (Number(s.duration) / 60).toFixed(2) : 1),
          orders_count: s.orders_count || 0,
          revenue: Number(s.revenue || s.total_sales || 0),
          status: 'completed',
        }));
      }

      // 3. Merge local shifts and API shifts (deduplicating by id or clock_in)
      const shiftMap = new Map<string, any>();
      mappedApiShifts.forEach((s) => shiftMap.set(String(s.id || s.clock_in), s));
      localShifts.forEach((s) => {
        const key = String(s.id || s.clock_in);
        if (!shiftMap.has(key)) {
          shiftMap.set(key, s);
        }
      });

      const mergedShifts = Array.from(shiftMap.values()).sort(
        (a, b) => new Date(b.clock_in || 0).getTime() - new Date(a.clock_in || 0).getTime()
      );

      setCashierPastShifts(mergedShifts);
      if (typeof window !== 'undefined') {
        localStorage.setItem(`pos_shifts_user_${activeId}`, JSON.stringify(mergedShifts));
      }
    } catch (err) {
      console.warn('[CartContext] Could not sync cashier shifts from API:', err);
    }
  };

  const deleteCashierShift = async (shiftId: string | number) => {
    try {
      const activeId = cashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier_id') : '') || '1';
      // 1. Delete from backend API
      try {
        await fetch(`/api/shifts?id=${shiftId}`, { method: 'DELETE' });
      } catch (e) {
        console.warn('API shift delete warning:', e);
      }

      // 2. Remove from state and localStorage
      setCashierPastShifts((prev) => {
        const updated = prev.filter((s) => String(s.id) !== String(shiftId));
        if (typeof window !== 'undefined') {
          localStorage.setItem(`pos_shifts_user_${activeId}`, JSON.stringify(updated));
        }
        return updated;
      });
    } catch (err) {
      console.warn('Could not delete cashier shift:', err);
    }
  };

  const clearAllCashierShifts = async () => {
    try {
      const activeId = cashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier_id') : '') || '1';
      // 1. Delete all from backend API
      try {
        await fetch(`/api/shifts?clear_all=true`, { method: 'DELETE' });
      } catch (e) {
        console.warn('API shift clear warning:', e);
      }

      // 2. Reset state and localStorage
      setCashierPastShifts([]);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(`pos_shifts_user_${activeId}`);
        localStorage.removeItem('pos_shifts_user_1');
        localStorage.removeItem('pos_shifts_user_5');
      }
    } catch (err) {
      console.warn('Could not clear cashier shifts:', err);
    }
  };

  const clearAuthSessionAndCache = async () => {
    isLoggingOutRef.current = true;
    try {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('pos_current_shift_start');
      localStorage.removeItem('pos_current_shift_id');
      localStorage.removeItem('pos_current_cashier');
      localStorage.removeItem('pos_active_cashier_name');
      localStorage.removeItem('pos_active_cashier_id');
      localStorage.removeItem('pos_current_cashier_id');
      localStorage.removeItem('pos_current_role');
      localStorage.removeItem('pos_current_email');
      if (typeof document !== 'undefined') {
        document.cookie = 'auth_token=; path=/; max-age=0; SameSite=Lax';
      }
    } catch {}

    try {
      await mutate(() => true, undefined, { revalidate: false });
    } catch {}
  };

  const endShiftAndLogout = async () => {
    isLoggingOutRef.current = true;
    const envLogin = process.env.NEXT_PUBLIC_LOGIN_GATEWAY_URL || process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    const loginGatewayUrl =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';
    try {
      const uId = cashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier_id') : '') || '1';

      // 1. Compute shift summary and save to cashier past shifts
      const now = new Date();
      const start = shiftClockIn ? new Date(shiftClockIn) : new Date();
      const diffMinutes = Math.max(1, Math.round((now.getTime() - start.getTime()) / 60000));
      const hours = (diffMinutes / 60).toFixed(2);

      const shiftSummary = {
        id: activeShiftId || `shift-${Date.now()}`,
        employee_id: uId,
        cashier_name: cashierName,
        cashier_email: cashierEmail,
        clock_in: shiftClockIn,
        clock_out: now.toISOString(),
        total_hours: parseFloat(hours),
        orders_count: cashierOrders.length,
        revenue: cashierOrders.reduce((sum, o) => sum + (Number(o.grand_total) || 0), 0),
        status: 'completed',
      };

      // Clock out via backend API for Admin shift calculations
      try {
        await clockOutShift(uId, activeShiftId || undefined, {
          email: cashierEmail || undefined,
          name: cashierName || undefined,
          duration_minutes: diffMinutes,
        });
      } catch (e) {
        console.warn('Backend shift clock-out notice:', e);
      }

      // Direct Supabase safeguard: immediately set status to Off Duty and close open records
      try {
        const supabase = createClient();
        const nowIso = now.toISOString();
        if (uId) {
          await supabase.from('employees').update({ status: 'Off Duty' }).eq('id', uId);
          await supabase.from('shift_logs').update({ clock_out: nowIso, duration_minutes: diffMinutes }).eq('user_id', uId).is('clock_out', null);
          await supabase.from('employee_shifts').update({ clock_out: nowIso, status: 'completed' }).eq('employee_id', uId).is('clock_out', null);
          await supabase.from('attendances').update({ sign_out_time: nowIso, status: 'completed' }).eq('user_id', uId).is('sign_out_time', null);
        }
        if (cashierEmail) {
          await supabase.from('employees').update({ status: 'Off Duty' }).eq('email', cashierEmail);
        }
        if (cashierName && cashierName.toLowerCase() !== 'cashier') {
          await supabase.from('employees').update({ status: 'Off Duty' }).eq('name', cashierName);
        }
      } catch (sbErr) {
        console.warn('Direct Supabase logout sync notice:', sbErr);
      }

      try {
        const existingShifts = JSON.parse(localStorage.getItem(`pos_shifts_user_${uId}`) || '[]');
        localStorage.setItem(`pos_shifts_user_${uId}`, JSON.stringify([shiftSummary, ...existingShifts]));
      } catch {}
    } finally {
      // 2. Clear auth_token, session keys, and all local SWR cache before redirecting
      await clearAuthSessionAndCache();
      window.location.href = loginGatewayUrl;
    }
  };

  const switchCashier = async (name: string, role: string, email?: string) => {
    isLoggingOutRef.current = true;
    setCashierNameState(name);
    setCashierRoleState(role);
    if (email) setCashierEmailState(email);

    // Reset current active cart and ticket state
    setCashierOrders([]);
    setCashierPastShifts([]);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
    setActiveOrderNumber(formatOrderSeq(currentOrderSeq || 1));
    setHeldOrders([]);

    // Clear session tokens and SWR cache before redirecting to Login Gateway
    await clearAuthSessionAndCache();
    const envLogin = process.env.NEXT_PUBLIC_LOGIN_GATEWAY_URL || process.env.NEXT_PUBLIC_LOGIN_URL;
    const isVercel = typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app');
    window.location.href =
      envLogin && (!isVercel || !envLogin.includes('localhost'))
        ? envLogin
        : isVercel
          ? 'https://restaurant-login.vercel.app'
          : 'http://localhost:3005';
  };

  const [cashierAvatar, setCashierAvatar] = useState<string>('');
  const [terminalId, setTerminalId] = useState<string>('TER-01');
  const [taxRate, setTaxRate] = useState<number>(5);
  const [receiptPrinterConnected, setReceiptPrinterConnected] = useState<boolean>(true);
  const [cashDrawerConnected, setCashDrawerConnected] = useState<boolean>(true);

  // Thermal Receipt State
  const [receiptConfig, setReceiptConfig] = useState<ReceiptConfig>(DEFAULT_RECEIPT_CONFIG);
  const [activeReceiptData, setActiveReceiptData] = useState<ReceiptData | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);
  const [shouldAutoPrint, setShouldAutoPrint] = useState<boolean>(false);
  const [autoPrintReceiptOnCheckout, setAutoPrintReceiptOnCheckout] = useState<boolean>(true);

  // Cashier Logout Confirmation Modal State
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);
  const openLogoutModal = () => setIsLogoutModalOpen(true);
  const closeLogoutModal = () => setIsLogoutModalOpen(false);

  // Restaurant Brand Identity State (Synchronized across all portals via Admin settings & API)
  const [restaurantName, setRestaurantName] = useState<string>('SanPOS Gourmet');
  const [restaurantLogo, setRestaurantLogo] = useState<string>('');

  // Terminal Realtime Notifications & Alerts Feed State
  const [notifications, setNotifications] = useState<PosNotification[]>(DEFAULT_INITIAL_NOTIFICATIONS);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('pos_cashier_notifications');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNotifications(parsed);
        }
      }
    } catch (e) {
      console.warn('Failed to load notifications from localStorage:', e);
    }
  }, []);

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => !n.isRead).length;
  }, [notifications]);

  const addNotification = (notif: Omit<PosNotification, 'id' | 'time'> & { id?: string; time?: string }) => {
    const item: PosNotification = {
      ...notif,
      id: notif.id || `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: notif.time || 'Just now',
      isRead: notif.isRead ?? false,
    };
    setNotifications((prev) => {
      const updated = [item, ...prev.filter((n) => n.id !== item.id)];
      try {
        localStorage.setItem('pos_cashier_notifications', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      try {
        localStorage.setItem('pos_cashier_notifications', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, isRead: true }));
      try {
        localStorage.setItem('pos_cashier_notifications', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const toggleNotificationRead = (id: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, isRead: !n.isRead } : n));
      try {
        localStorage.setItem('pos_cashier_notifications', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      try {
        localStorage.setItem('pos_cashier_notifications', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    try {
      localStorage.setItem('pos_cashier_notifications', JSON.stringify([]));
    } catch {}
  };

  useEffect(() => {
    const handleNewNotif = (e: Event) => {
      const customEvt = e as CustomEvent;
      if (customEvt.detail) {
        addNotification(customEvt.detail);
      }
    };
    window.addEventListener('pos:add-notification', handleNewNotif);
    return () => window.removeEventListener('pos:add-notification', handleNewNotif);
  }, []);

  const cashierInitials = useMemo(() => {
    if (!cashierName) return 'AR';
    const parts = cashierName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [cashierName]);

  // Initialize from localStorage (default: professional Light Mode)
  useEffect(() => {
    try {
      const stored = localStorage.getItem('pos_theme') as ThemeMode | null;
      if (stored === 'dark') {
        setThemeState('dark');
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        setThemeState('light');
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
      }

      const storedWidth = localStorage.getItem('pos_ticket_width');
      if (storedWidth) {
        const parsedWidth = parseInt(storedWidth, 10);
        if (parsedWidth >= 280 && parsedWidth <= 750) {
          setTicketWidthState(parsedWidth);
        }
      }

      const storedSound = localStorage.getItem('pos_sound_enabled');
      if (storedSound !== null) {
        setSoundEnabled(storedSound === 'true');
      }

      // Purge any legacy un-isolated mock order storage
      localStorage.removeItem('pos_cashier_order_history');

      const storedReceiptCfg = localStorage.getItem('pos_receipt_config');
      if (storedReceiptCfg) {
        try {
          const parsedCfg = JSON.parse(storedReceiptCfg);
          if (parsedCfg && typeof parsedCfg === 'object') {
            setReceiptConfig((prev) => ({ ...prev, ...parsedCfg }));
          }
        } catch {
          // ignore
        }
      }

      const storedAutoPrint = localStorage.getItem('pos_auto_print_receipt');
      if (storedAutoPrint !== null) {
        setAutoPrintReceiptOnCheckout(storedAutoPrint === 'true');
      }

      // Load active cashier credentials from localStorage
      const storedCashier = localStorage.getItem('pos_current_cashier') || localStorage.getItem('pos_active_cashier_name');
      if (storedCashier) {
        setCashierNameState(storedCashier);
      }
      const storedRole = localStorage.getItem('pos_current_role');
      if (storedRole) {
        setCashierRoleState(storedRole);
      }
      const storedEmail = localStorage.getItem('pos_current_email');
      if (storedEmail) {
        setCashierEmailState(storedEmail);
      }
      const storedCashierId = localStorage.getItem('pos_current_cashier_id') || localStorage.getItem('pos_active_cashier_id');
      if (storedCashierId) {
        setCashierIdState(storedCashierId);
      }
      const storedPhone = localStorage.getItem('pos_current_phone');
      if (storedPhone) setCashierPhoneState(storedPhone);
      const storedDept = localStorage.getItem('pos_current_department');
      if (storedDept) setCashierDepartmentState(storedDept);
      const storedTiming = localStorage.getItem('pos_current_shift_timing');
      if (storedTiming) setCashierShiftTimingState(storedTiming);
      const storedCode = localStorage.getItem('pos_current_code');
      if (storedCode) setCashierCodeState(storedCode);
      const storedRate = localStorage.getItem('pos_current_hourly_rate');
      if (storedRate) setCashierHourlyRateState(storedRate);

      // --- CASHIER SESSION ISOLATION & CART SCOPING ---
      // 1. Decode current auth_token to get logged-in user's ID (decoded.sub)
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token');
      let loggedInUserId: string | null = null;
      if (token && token.includes('.')) {
        try {
          const parts = token.split('.');
          const payload = JSON.parse(decodeURIComponent(escape(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))));
          loggedInUserId = String(payload.sub ?? payload.id ?? '');
        } catch {}
      }

      const activeUid = loggedInUserId || storedCashierId || '1';
      setCashierIdState(activeUid);
      localStorage.setItem('pos_current_cashier_id', activeUid);

      // 2. Compare logged-in user's ID to cashierId stored in the local cart state
      let storedCartState: { cashierId?: string; items?: CartItem[] } | null = null;
      try {
        const rawCartState = localStorage.getItem('pos_cart_state');
        if (rawCartState) {
          storedCartState = JSON.parse(rawCartState);
        }
      } catch {}

      const storedCartCashierId = storedCartState?.cashierId || localStorage.getItem('pos_cart_cashier_id');

      if (storedCartCashierId && loggedInUserId && storedCartCashierId !== loggedInUserId) {
        // New cashier logged in! Instantly clear local cart state and SWR cache to present an empty slate.
        console.log(`[Session Isolation] New cashier detected (${storedCartCashierId} -> ${loggedInUserId}). Clearing cart and purging SWR cache.`);
        setCart([]);
        setNotes('');
        setDiscountPercent(0);
        setActiveCouponCode('');
        setAppliedPromoName('');
        setCustomerName('');
        setCustomerPhone('');
        setCashierOrders([]);
        setHeldOrders([]);
        localStorage.removeItem('pos_cart');
        localStorage.removeItem('pos_held_orders');
        localStorage.setItem('pos_cart_cashier_id', loggedInUserId);
        localStorage.setItem('pos_cart_state', JSON.stringify({ cashierId: loggedInUserId, items: [] }));

        // Purge cashier-scoped SWR cache without blanking shared Admin menu catalog
        mutate(
          (key) => typeof key === 'string' && !key.includes('product') && !key.includes('categor'),
          undefined,
          { revalidate: false }
        );
        // Revalidate orders & catalog for the new cashier
        mutate('/orders');
        mutate('/api/orders');
        mutate('/products');
        mutate('/categories');
      } else {
        // Same cashier or first login: retain / restore their scoped cart
        localStorage.setItem('pos_cart_cashier_id', activeUid);
        let restoredCart: CartItem[] = [];
        if (storedCartState && (!storedCartState.cashierId || storedCartState.cashierId === activeUid) && Array.isArray(storedCartState.items)) {
          restoredCart = storedCartState.items;
        } else {
          const savedCart = localStorage.getItem(`pos_cart_${activeUid}`);
          if (savedCart) {
            try {
              const parsed = JSON.parse(savedCart);
              if (Array.isArray(parsed)) {
                restoredCart = parsed;
              }
            } catch {}
          }
        }
        if (restoredCart.length > 0) {
          setCart(restoredCart);
        }
      }
      setIsCartHydrated(true);

      // Sync real orders and completed shifts scoped strictly to this authenticated cashier
      const uid = activeUid;
      syncCashierOrdersFromApi(uid, storedEmail || undefined, storedCashier || undefined);
      syncCashierShiftsFromApi(uid, storedEmail || undefined, storedCashier || undefined);

      // Initialize shift clock-in with backend API
      const storedShiftStart = localStorage.getItem('pos_current_shift_start');
      if (storedShiftStart) {
        setShiftClockIn(storedShiftStart);
      } else {
        const nowIso = new Date().toISOString();
        setShiftClockIn(nowIso);
        try {
          localStorage.setItem('pos_current_shift_start', nowIso);
        } catch {}
      }

      const storedShiftId = localStorage.getItem('pos_current_shift_id');
      if (storedShiftId) {
        setActiveShiftId(storedShiftId);
      } else {
        clockInShift(uid, {
          email: storedEmail || undefined,
          name: storedCashier || undefined,
          role: storedRole || undefined,
        }).then((res) => {
          if (res && res.id) {
            setActiveShiftId(res.id);
            try {
              localStorage.setItem('pos_current_shift_id', String(res.id));
            } catch {}
          }
        }).catch(() => {});
      }
    } catch {
      // ignore
    }
  }, []);

  // Live Shift Duration counter
  useEffect(() => {
    const updateTimer = () => {
      if (!shiftClockIn) return;
      const start = new Date(shiftClockIn).getTime();
      const now = Date.now();
      const diffMs = Math.max(0, now - start);
      const mins = Math.floor(diffMs / 60000);
      const hours = Math.floor(mins / 60);
      const remMins = mins % 60;
      if (hours > 0) {
        setShiftDuration(`${hours}h ${remMins}m active`);
      } else {
        setShiftDuration(`${remMins}m active`);
      }
    };
    updateTimer();
    const interval = setInterval(updateTimer, 30000);
    return () => clearInterval(interval);
  }, [shiftClockIn]);

  // Fetch full employee profile from Admin API on mount
  useEffect(() => {
    refreshCashierProfileFromApi();
  }, []);

  // Listen to cashier session changes from AuthGuard / Login portal
  useEffect(() => {
    const handleCashierSync = (e: Event) => {
      const customEvt = e as CustomEvent;
      if (customEvt.detail) {
        const { name, role, email, id, isNewCashier } = customEvt.detail;
        if (name) setCashierNameState(name);
        if (role) setCashierRoleState(role);
        if (email) setCashierEmailState(email);
        if (id) setCashierIdState(id);

        const targetId = id || cashierId || (typeof window !== 'undefined' ? localStorage.getItem('pos_current_cashier_id') : '') || '1';

        if (isNewCashier) {
          // Reset active draft order state & SWR cache for new cashier session
          setCart([]);
          setCustomerName('');
          setCustomerPhone('');
          setNotes('');
          setDiscountPercent(0);
          setActiveCouponCode('');
          setAppliedPromoName('');
          setCashierOrders([]);
          setActiveOrderNumber(formatOrderSeq(currentOrderSeq || 1));
          setHeldOrders([]);
          try {
            localStorage.setItem('pos_cart_cashier_id', String(targetId));
            localStorage.setItem('pos_cart_state', JSON.stringify({ cashierId: String(targetId), items: [] }));
          } catch {}
          mutate(
            (key) => typeof key === 'string' && !key.includes('product') && !key.includes('categor'),
            undefined,
            { revalidate: false }
          );
          mutate('/orders');
          mutate('/api/orders');
          mutate('/products');
          mutate('/categories');
          setIsCartHydrated(true);

          // Start fresh shift clock in for new cashier
          const newClockIn = new Date().toISOString();
          setShiftClockIn(newClockIn);
          try {
            localStorage.setItem('pos_current_shift_start', newClockIn);
          } catch {}
          clockInShift(targetId)
            .then((res) => {
              if (res && res.id) {
                setActiveShiftId(res.id);
                localStorage.setItem('pos_current_shift_id', String(res.id));
              }
            })
            .catch(() => {});
        } else {
          // If this cashier has a saved cart session, restore it
          const savedUserCart = localStorage.getItem(`pos_cart_${targetId}`);
          if (savedUserCart) {
            try {
              const parsed = JSON.parse(savedUserCart);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setCart(parsed);
              }
            } catch {}
          }
        }

        // Synchronize this specific cashier's orders & completed shifts
        syncCashierOrdersFromApi(targetId, email, name);
        syncCashierShiftsFromApi(targetId, email, name);
        refreshCashierProfileFromApi(targetId, email, name);
      }
    };
    window.addEventListener('pos:cashier-session-sync', handleCashierSync);
    return () => window.removeEventListener('pos:cashier-session-sync', handleCashierSync);
  }, [cashierId]);

  // Fetch live settings (restaurantName, restaurantLogo, taxRate, currency configured centrally by Admin)
  useEffect(() => {
    // 1. Initial brand state from localStorage for instantaneous hydration
    const initialBrand = getStoredBrandSettings();
    if (initialBrand.restaurantName) {
      setRestaurantName(initialBrand.restaurantName);
      setReceiptConfig((prev) => ({ ...prev, restaurantName: initialBrand.restaurantName }));
      updateBrowserTitle('POS Terminal', initialBrand.restaurantName);
    }
    if (initialBrand.restaurantLogo) {
      setRestaurantLogo(initialBrand.restaurantLogo);
      updateBrowserFavicon(initialBrand.faviconUrl || initialBrand.restaurantLogo);
    }

    let isMounted = true;
    const loadSettings = async () => {
      try {
        const settings: any = await fetchSettings();
        if (isMounted && settings) {
          const name = settings.pos_brand_name || settings.restaurant_name || settings.app_name || settings.name;
          if (name) {
            setRestaurantName(name);
            setReceiptConfig((prev) => ({ ...prev, restaurantName: name }));
            updateBrowserTitle('POS Terminal', name);
          }
          const rawLogo = settings.app_logo || settings.logo_url || settings.logo;
          const rawFavicon = settings.app_favicon || settings.favicon_url || settings.favicon || rawLogo;
          const logo = resolveBrandAssetUrl(rawLogo);
          const favicon = resolveBrandAssetUrl(rawFavicon);
          if (logo) {
            setRestaurantLogo(logo);
          }
          if (favicon) {
            updateBrowserFavicon(favicon);
          }
          if (typeof settings.tax_rate === 'number' || typeof settings.tax_rate === 'string') {
            const parsedRate = Number(settings.tax_rate);
            if (!isNaN(parsedRate) && parsedRate >= 0) {
              setTaxRate(parsedRate);
            }
          }
          if (settings.currency || settings.currency_symbol) {
            setCurrencySymbol(settings.currency || settings.currency_symbol || 'Rs. ');
          }
        }
      } catch (err) {
        // Fallback default
      }
    };

    loadSettings();

    // 2. Realtime listener for broadcast brand updates from other portals (e.g. Settings / Admin)
    const handleBrandUpdate = (e: any) => {
      const detail = e.detail;
      if (detail) {
        if (detail.restaurantName) {
          setRestaurantName(detail.restaurantName);
          setReceiptConfig((prev) => ({ ...prev, restaurantName: detail.restaurantName }));
          updateBrowserTitle('POS Terminal', detail.restaurantName);
        }
        const rawLogo = detail.restaurantLogo || detail.logo_url || detail.logo || detail.app_logo;
        const logo = resolveBrandAssetUrl(rawLogo);
        const favicon = resolveBrandAssetUrl(detail.faviconUrl || detail.favicon || rawLogo);
        if (logo) {
          setRestaurantLogo(logo);
          updateBrowserFavicon(favicon);
        }
        if (detail.currency) {
          setCurrencySymbol(detail.currency);
        }
      }
    };
    window.addEventListener('restaurant-settings-updated', handleBrandUpdate);

    // Cross-tab synchronization via storage event
    const handleStorageUpdate = (e: StorageEvent) => {
      if (e.key === 'pos_restaurant_settings' || e.key === null) {
        const detail = getStoredBrandSettings();
        if (detail.restaurantName) {
          setRestaurantName(detail.restaurantName);
          setReceiptConfig((prev) => ({ ...prev, restaurantName: detail.restaurantName }));
          updateBrowserTitle('POS Terminal', detail.restaurantName);
        }
        if (detail.restaurantLogo) {
          setRestaurantLogo(detail.restaurantLogo);
          updateBrowserFavicon(detail.faviconUrl || detail.restaurantLogo);
        }
        if (detail.currency) {
          setCurrencySymbol(detail.currency);
        }
      }
    };
    window.addEventListener('storage', handleStorageUpdate);

    // Re-check periodically so when admin updates settings in dashboard, POS adapts automatically
    const interval = setInterval(loadSettings, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('restaurant-settings-updated', handleBrandUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, []);

  const updateRestaurantSettings = async (updates: Partial<RestaurantSettings>) => {
    const newName = updates.restaurant_name || updates.name || restaurantName;
    const newLogo = updates.logo_url || updates.logo || restaurantLogo;
    const newFavicon = updates.favicon_url || updates.favicon || newLogo;
    const newCurrency = updates.currency || updates.currency_symbol || currencySymbol;

    if (updates.restaurant_name || updates.name) {
      setRestaurantName(newName);
      setReceiptConfig((prev) => ({ ...prev, restaurantName: newName }));
      updateBrowserTitle('POS Terminal', newName);
    }
    if (updates.logo_url || updates.logo) {
      setRestaurantLogo(newLogo);
    }
    if (newFavicon) {
      updateBrowserFavicon(newFavicon);
    }
    if (updates.currency || updates.currency_symbol) {
      setCurrencySymbol(newCurrency);
    }
    if (typeof updates.tax_rate === 'number') {
      setTaxRate(updates.tax_rate);
    }

    broadcastBrandSettings({
      restaurantName: newName,
      restaurantLogo: newLogo,
      faviconUrl: newFavicon,
      currency: newCurrency,
    });

    try {
      await updateSettings(updates);
    } catch (err) {
      console.warn('Backend updateSettings failed, saved locally:', err);
    }
  };

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('pos_theme', newTheme);
      document.documentElement.classList.toggle('dark', newTheme === 'dark');
      document.documentElement.setAttribute('data-theme', newTheme);
    } catch {
      // ignore
    }
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const setTicketWidth = (w: number) => {
    const clamped = Math.max(280, Math.min(750, Math.round(w)));
    setTicketWidthState(clamped);
    try {
      localStorage.setItem('pos_ticket_width', clamped.toString());
    } catch {
      // ignore
    }
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pos_sound_enabled', next.toString());
      } catch {
        // ignore
      }
      return next;
    });
  };

  const playBeep = (type: 'add' | 'remove' | 'checkout' | 'hold' = 'add') => {
    if (soundEnabled) {
      playWebAudio(type);
    }
  };

  const updateReceiptConfig = (updates: Partial<ReceiptConfig>) => {
    setReceiptConfig((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem('pos_receipt_config', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const openReceiptModal = (data: ReceiptData, autoPrint: boolean = false) => {
    setActiveReceiptData(data);
    setShouldAutoPrint(autoPrint);
    setIsReceiptModalOpen(true);
  };

  const closeReceiptModal = () => {
    setIsReceiptModalOpen(false);
    setShouldAutoPrint(false);
    setActiveReceiptData(null);
  };

  const printReceiptDirect = (data: ReceiptData) => {
    setActiveReceiptData(data);
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        window.print();
      }, 100);
    }
  };

  // Add product to cart with tactile sound and promotional rules
  const addToCart = (product: Product) => {
    playBeep('add');
    const bogoInfo = promoContext?.getBogoForProduct(product.id);
    const promoInfo = promoContext?.getPromoForProduct(product.id, Number(product.price));

    const finalPrice = promoInfo?.isPromo ? promoInfo.discountPrice : Number(product.price);
    const productToAdd: Product = {
      ...product,
      price: finalPrice,
      old_price: promoInfo?.isPromo ? promoInfo.originalPrice : product.old_price,
    };

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id && !item.isPromoReward);
      let updatedCart: CartItem[];

      if (existing) {
        const newQty = existing.quantity + 1;
        updatedCart = prev.map((item) =>
          item.product.id === product.id && !item.isPromoReward
            ? { ...item, quantity: newQty }
            : item
        );

        // Scale free BOGO reward product if present
        if (bogoInfo?.isBogoTrigger) {
          const rewardIndex = updatedCart.findIndex(
            (item) => item.isPromoReward && item.promoTriggerProductId === product.id
          );
          if (rewardIndex >= 0) {
            updatedCart[rewardIndex] = {
              ...updatedCart[rewardIndex],
              quantity: bogoInfo.rewardQuantity * newQty,
            };
          }
        }
      } else {
        const newItem: CartItem = {
          product: productToAdd,
          quantity: 1,
          isPromoDiscounted: promoInfo?.isPromo ?? false,
          promoOriginalPrice: promoInfo?.originalPrice,
          promoDiscountAmount: promoInfo?.savings,
          promoCode: promoInfo?.promoCode,
          promoName: promoInfo?.promoName,
        };
        updatedCart = [...prev, newItem];

        // Automatically add free BOGO reward product
        if (bogoInfo?.isBogoTrigger) {
          const rewardProdName =
            bogoInfo.rewardProductId === 9 ? 'Roghni Naan' : `Free Dish #${bogoInfo.rewardProductId}`;
          const rewardItem: CartItem = {
            product: {
              id: bogoInfo.rewardProductId,
              name: rewardProdName,
              sku: 'PROMO-FREE',
              price: 0,
              old_price: 80,
              dietary_type: 'veg',
            },
            quantity: bogoInfo.rewardQuantity,
            itemNotes: `[PROMO FREE] ${bogoInfo.promoName}`,
            isPromoReward: true,
            promoTriggerProductId: product.id,
            promoName: bogoInfo.promoName,
          };
          updatedCart.push(rewardItem);
          toast.success(
            `🎁 BOGO Deal Applied: ${bogoInfo.rewardQuantity}x Free Naan added for ${product.name}!`
          );
        }
      }

      return updatedCart;
    });
  };

  const removeFromCart = (productId: number) => {
    playBeep('remove');
    setCart((prev) =>
      prev.filter(
        (item) => item.product.id !== productId && item.promoTriggerProductId !== productId
      )
    );
  };

  const updateQuantity = (productId: number, delta: number) => {
    playBeep(delta > 0 ? 'add' : 'remove');
    const bogoInfo = promoContext?.getBogoForProduct(productId);

    setCart((prev) => {
      const targetItem = prev.find((item) => item.product.id === productId && !item.isPromoReward);
      if (!targetItem) return prev;

      const newQty = targetItem.quantity + delta;
      if (newQty <= 0) {
        return prev.filter(
          (item) => item.product.id !== productId && item.promoTriggerProductId !== productId
        );
      }

      return prev.map((item) => {
        if (item.product.id === productId && !item.isPromoReward) {
          return { ...item, quantity: newQty };
        }
        if (
          bogoInfo?.isBogoTrigger &&
          item.isPromoReward &&
          item.promoTriggerProductId === productId
        ) {
          return { ...item, quantity: bogoInfo.rewardQuantity * newQty };
        }
        return item;
      });
    });
  };

  const setQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const bogoInfo = promoContext?.getBogoForProduct(productId);
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === productId && !item.isPromoReward) {
          return { ...item, quantity };
        }
        if (
          bogoInfo?.isBogoTrigger &&
          item.isPromoReward &&
          item.promoTriggerProductId === productId
        ) {
          return { ...item, quantity: bogoInfo.rewardQuantity * quantity };
        }
        return item;
      })
    );
  };

  const applyCoupon = (code: string) => {
    if (!promoContext) return { success: false, message: 'Promotions service unavailable' };
    const res = promoContext.applyPromoCode(code, subtotal);
    if (res.valid) {
      setActiveCouponCode(code.trim().toUpperCase());
      setAppliedPromoName(res.promo?.name || 'Coupon Applied');
      if (res.discountPercent) {
        setDiscountPercent(res.discountPercent);
      }
      toast.success(res.message);
      return { success: true, message: res.message };
    } else {
      toast.error(res.message);
      return { success: false, message: res.message };
    }
  };

  const removeCoupon = () => {
    setActiveCouponCode('');
    setAppliedPromoName('');
    setDiscountPercent(0);
    toast.info('Coupon code removed.');
  };

  const clearCart = () => {
    setCart([]);
    setNotes('');
    setDiscountPercent(0);
    setActiveCouponCode('');
    setAppliedPromoName('');
    setCustomerName('');
    setCustomerPhone('');
    try {
      const currentId = cashierId || localStorage.getItem('pos_cart_cashier_id') || '1';
      localStorage.removeItem(`pos_cart_${currentId}`);
      localStorage.setItem('pos_cart_state', JSON.stringify({ cashierId: currentId, items: [] }));
    } catch {}
  };

  // Persist cart scoped to the active cashier ID (only after initial mount hydration completes)
  useEffect(() => {
    if (typeof window === 'undefined' || !isCartHydrated || isLoggingOutRef.current) return;
    const currentId = cashierId || localStorage.getItem('pos_cart_cashier_id') || '1';
    try {
      localStorage.setItem('pos_cart_cashier_id', String(currentId));
      localStorage.setItem('pos_cart_state', JSON.stringify({ cashierId: String(currentId), items: cart }));
      if (cart.length > 0) {
        localStorage.setItem(`pos_cart_${currentId}`, JSON.stringify(cart));
      } else {
        localStorage.removeItem(`pos_cart_${currentId}`);
      }
    } catch {}
  }, [cart, cashierId, isCartHydrated]);

  // Calculations
  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + Number(item.product.price) * item.quantity, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    return Math.round(subtotal * (discountPercent / 100));
  }, [subtotal, discountPercent]);

  const taxableAmount = useMemo(() => {
    return Math.max(0, subtotal - discountAmount);
  }, [subtotal, discountAmount]);

  const updateItemNotes = (productId: number, itemNotes: string) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, itemNotes } : item
      )
    );
  };

  const tax = useMemo(() => {
    return Math.round(taxableAmount * (taxRate / 100) * 10) / 10;
  }, [taxableAmount, taxRate]);

  const grandTotal = useMemo(() => {
    return Math.round((taxableAmount + tax));
  }, [taxableAmount, tax]);

  const totalItems = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.quantity, 0);
  }, [cart]);

  // Hold current order (Park Ticket as Draft - never wastes atomic sequence numbers)
  const holdCurrentOrder = () => {
    if (cart.length === 0) return;
    playBeep('hold');
    const newHeld: HeldOrder = {
      id: `HELD-${Date.now()}`,
      orderNumber: `Draft Ticket`,
      createdAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      tableNumber,
      customerName: customerName || 'Guest',
      cart: [...cart],
      orderType,
      orderChannel,
      grandTotal,
    };
    setHeldOrders((prev) => [newHeld, ...prev]);

    // Non-blocking sync to Supabase pos_saved_carts
    try {
      const supabase = createClient();
      supabase.from('pos_saved_carts').insert({
        cashier_id: cashierId || '1',
        station_name: 'POS Terminal',
        cart_items: cart,
        cart_metadata: { tableNumber, orderType, orderChannel },
        customer_name: customerName || 'Guest',
        notes: notes || 'Draft Ticket',
        total_amount: grandTotal,
        status: 'draft',
      }).then();
    } catch {
      // Non-blocking
    }

    setIsDraftTicket(false);
    clearCart();
  };

  // Recall held order
  const recallHeldOrder = (id: string) => {
    const found = heldOrders.find((h) => h.id === id);
    if (!found) return;
    playBeep('add');
    setCart(found.cart);
    setTableNumber(found.tableNumber);
    setCustomerName(found.customerName);
    setOrderType(found.orderType);
    setOrderChannel(found.orderChannel);
    setIsDraftTicket(true);
    setHeldOrders((prev) => prev.filter((h) => h.id !== id));
  };

  const deleteHeldOrder = (id: string) => {
    playBeep('remove');
    setHeldOrders((prev) => prev.filter((h) => h.id !== id));
  };

  // Cashier Order & Invoice recording
  const recordCashierOrder = (orderData: Partial<CashierOrderRecord> & { order_number: string }) => {
    setCashierOrders((prev) => {
      const existingIndex = prev.findIndex(
        (o) => o.order_number === orderData.order_number || (orderData.id && o.id === orderData.id)
      );

      let updated: CashierOrderRecord[];
      if (existingIndex >= 0) {
        // Update existing record (e.g., status changed to Completed or settled)
        const existing = prev[existingIndex];
        const merged: CashierOrderRecord = {
          ...existing,
          ...orderData,
          cashier_name: orderData.cashier_name || existing.cashier_name || cashierName,
          items: orderData.items || existing.items,
        };
        updated = [...prev];
        updated[existingIndex] = merged;
      } else {
        // Add new order record to top
        const newRecord: CashierOrderRecord = {
          id: orderData.id || `ord-${Date.now()}`,
          order_number: orderData.order_number,
          cashier_name: orderData.cashier_name || cashierName,
          table_number: orderData.table_number || tableNumber || 'Table 01',
          customer_name: orderData.customer_name || customerName || 'Walk-in Guest',
          customer_phone: orderData.customer_phone || customerPhone || '',
          order_type: orderData.order_type || orderType,
          payment_method: orderData.payment_method || paymentMethod,
          subtotal: orderData.subtotal ?? subtotal,
          discount: orderData.discount ?? discountAmount,
          tax: orderData.tax ?? tax,
          grand_total: orderData.grand_total ?? grandTotal,
          status: orderData.status || 'In Kitchen',
          created_at: orderData.created_at || new Date().toISOString(),
          items: orderData.items || cart.map((i) => ({
            name: i.product.name,
            quantity: i.quantity,
            price: Number(i.product.price),
            itemNotes: i.itemNotes,
          })),
          notes: orderData.notes,
        };
        updated = [newRecord, ...prev];
      }

      try {
        const uId = cashierId || '1';
        localStorage.setItem(`pos_orders_user_${uId}`, JSON.stringify(updated));
        localStorage.removeItem('pos_cashier_order_history');
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const clearCashierHistory = () => {
    setCashierOrders([]);
    try {
      const uId = cashierId || '1';
      localStorage.removeItem(`pos_orders_user_${uId}`);
      localStorage.removeItem('pos_cashier_order_history');
    } catch {
      // ignore
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        addToCart,
        removeFromCart,
        updateQuantity,
        setQuantity,
        updateItemNotes,
        clearCart,
        orderType,
        setOrderType,
        orderChannel,
        setOrderChannel,
        selectedBrand,
        setSelectedBrand,
        tableNumber,
        setTableNumber,
        customerName,
        setCustomerName,
        customerPhone,
        setCustomerPhone,
        waiter,
        setWaiter,
        dietaryFilter,
        setDietaryFilter,
        activeNavbarTab,
        setActiveNavbarTab,
        activeRecentOrderFilter,
        setActiveRecentOrderFilter,
        activeOrderNumber,
        setActiveOrderNumber,
        isDraftTicket,
        setIsDraftTicket,
        refreshNextReceiptNumber,
        generateNextOrderNumber,
        syncWithRemoteOrderMax,
        currencySymbol,
        setCurrencySymbol,
        notes,
        setNotes,
        paymentMethod,
        setPaymentMethod,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        activeTab,
        setActiveTab,
        theme,
        toggleTheme,
        setTheme,
        ticketWidth,
        setTicketWidth,
        isTicketCollapsed,
        setIsTicketCollapsed,
        discountPercent,
        setDiscountPercent,
        discountAmount,
        activeCouponCode,
        appliedPromoName,
        applyCoupon,
        removeCoupon,
        heldOrders,
        holdCurrentOrder,
        recallHeldOrder,
        deleteHeldOrder,
        soundEnabled,
        toggleSound,
        playBeep,
        subtotal,
        tax,
        grandTotal,
        totalItems,
        completedOrder,
        setCompletedOrder,
        cashierName,
        setCashierName,
        cashierRole,
        setCashierRole,
        cashierEmail,
        setCashierEmail,
        cashierPhone,
        setCashierPhone,
        cashierDepartment,
        setCashierDepartment,
        cashierShiftTiming,
        setCashierShiftTiming,
        cashierCode,
        setCashierCode,
        cashierHourlyRate,
        setCashierHourlyRate,
        cashierId,
        setCashierId,
        switchCashier,
        shiftClockIn,
        activeShiftId,
        shiftDuration,
        cashierPastShifts,
        endShiftAndLogout,
        refreshCashierProfileFromApi,
        syncCashierOrdersFromApi,
        syncCashierShiftsFromApi,
        deleteCashierShift,
        clearAllCashierShifts,
        updateMyPassword,
        cashierAvatar,
        setCashierAvatar,
        cashierInitials,
        terminalId,
        setTerminalId,
        taxRate,
        setTaxRate,
        receiptPrinterConnected,
        setReceiptPrinterConnected,
        cashDrawerConnected,
        setCashDrawerConnected,
        cashierOrders,
        recordCashierOrder,
        clearCashierHistory,
        receiptConfig,
        updateReceiptConfig,
        activeReceiptData,
        isReceiptModalOpen,
        shouldAutoPrint,
        openReceiptModal,
        closeReceiptModal,
        printReceiptDirect,
        autoPrintReceiptOnCheckout,
        setAutoPrintReceiptOnCheckout,
        isLogoutModalOpen,
        openLogoutModal,
        closeLogoutModal,
        restaurantName,
        setRestaurantName,
        restaurantLogo,
        setRestaurantLogo,
        updateRestaurantSettings,
        notifications,
        unreadNotificationsCount,
        addNotification,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        toggleNotificationRead,
        dismissNotification,
        clearAllNotifications,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
