export type DeliveryStatus =
  | 'PENDING_RIDER'
  | 'ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type KitchenStatus = 'QUEUED' | 'PREPARING' | 'READY' | 'COMPLETED';

export type OrderType = 'DINE-IN' | 'TAKEAWAY' | 'DELIVERY';

export type PaymentMethod = 'COD' | 'CASH' | 'PREPAID' | 'CARD' | 'ONLINE';

export type PaymentStatus = 'PENDING' | 'PAID' | 'UNPAID' | 'REFUNDED';

export interface OrderItem {
  id: string | number;
  name: string;
  quantity: number;
  unit_price: number;
  total_price?: number;
  notes?: string;
  special_prep?: string;
}

export interface Customer {
  id?: string;
  name: string;
  phone: string;
  address: string;
  landmark?: string;
  instructions?: string;
  latitude?: number;
  longitude?: number;
}

export interface DeliveryOrder {
  id: string;
  ticket_id: string;
  order_number: string;
  order_type?: OrderType;
  table_number?: string;
  cashier_name?: string;
  rider_id: string;
  rider_name?: string;
  customer_name?: string;
  customer_phone?: string;
  delivery_address?: string;
  customer: Customer;
  items: OrderItem[];
  subtotal: number;
  tax?: number;
  delivery_fee: number;
  discount?: number;
  total_amount?: number;
  grand_total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  kitchen_status?: KitchenStatus;
  delivery_status?: DeliveryStatus;
  status: DeliveryStatus;
  created_at: string;
  assigned_at?: string;
  picked_up_at?: string;
  delivered_at?: string;
  notes?: string;
  estimated_minutes?: number;
}

export type StatusFilter = 'ALL' | 'ASSIGNED' | 'PICKED_UP' | 'OUT_FOR_DELIVERY' | 'COMPLETED';

export type RiderDutyStatus = 'IDLE_WAITING' | 'BUSY_ON_TRIP' | 'OFFLINE';

export interface RiderProfile {
  id?: string;
  rider_id: string;
  name: string;
  phone?: string;
  is_online: boolean;
  duty_status: RiderDutyStatus;
  active_orders_count: number;
  vehicle_type?: string;
  vehicle_plate?: string | null;
  station_name?: string | null;
  max_active_orders?: number;
  payout_rate?: number;
  total_cod_held?: number;
  is_approved?: boolean;
  last_status_changed_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface RiderPreferences {
  user_id?: string;
  theme: 'light' | 'dark';
  last_active_tab: StatusFilter;
  collapsed_card_items: boolean;
  updated_at?: string;
}

// Ambient declaration for environments without @types/node loaded
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      [key: string]: string | undefined;
    }
  }
}

