export type RiderDutyStatus = 'IDLE_WAITING' | 'BUSY_ON_TRIP' | 'OFFLINE';

export type DeliveryStatus =
  | 'OPEN_FOR_CLAIM'
  | 'ASSIGNED'
  | 'PICKED_UP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type SettlementType = 'SHIFT_CLOSE' | 'MID_DAY_DROP';

export interface RiderProfile {
  id?: string | undefined;
  rider_id: string;
  name: string;
  phone?: string | undefined;
  is_online: boolean;
  duty_status: RiderDutyStatus;
  active_orders_count: number;
  vehicle_type?: string | undefined;
  vehicle_plate?: string | undefined;
  station_name?: string | undefined;
  payout_rate?: number | undefined;
  max_active_orders?: number | undefined;
  is_approved?: boolean | undefined;
  total_cod_held?: number | undefined;
  last_status_changed_at?: string | undefined;
  created_at?: string | undefined;
  updated_at?: string | undefined;
}

export interface DeliveryOrderItem {
  id: string | number;
  name: string;
  quantity: number;
  unit_price: number;
}

export interface DeliveryTicket {
  id: string | number;
  order_number: string;
  ticket_id: string;
  customer_name: string;
  customer_phone?: string | undefined;
  delivery_address: string;
  items: DeliveryOrderItem[];
  subtotal: number;
  delivery_fee: number;
  grand_total: number;
  payment_method: string;
  payment_status: string;
  status: DeliveryStatus;
  rider_id?: string | undefined;
  rider_name?: string | undefined;
  notes?: string | undefined;
  created_at: string;
  assigned_at?: string | undefined;
  picked_up_at?: string | undefined;
  delivered_at?: string | undefined;
}

export interface RiderSettlementLog {
  id: string;
  rider_id: string;
  rider_name: string;
  admin_id: string;
  cod_cash_collected: number;
  payout_fees_paid: number;
  net_amount_settled: number;
  settlement_type: SettlementType;
  notes?: string | undefined;
  settled_at: string;
}

export interface FleetSettings {
  id: number;
  default_payout_per_delivery: number;
  commission_type: 'FIXED' | 'PERCENTAGE';
  commission_rate: number;
  max_concurrent_deliveries: number;
  auto_assign_enabled: boolean;
  currency_code: string;
  updated_at: string;
}

export interface RiderLedgerSummary {
  rider: RiderProfile;
  deliveriesToday: number;
  codCollectedToday: number;
  commissionEarnedToday: number;
  netBalance: number; // COD collected - commission earned
  pendingOrdersCount: number;
}
