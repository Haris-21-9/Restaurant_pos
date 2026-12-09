export type RiderDutyStatus = 'IDLE_WAITING' | 'BUSY_ON_TRIP' | 'OFFLINE';

export interface RiderProfile {
  id: number;
  name: string;
  phone: string;
  vehicle_type: string;
  vehicle_plate?: string;
  duty_status: RiderDutyStatus;
  idle_since?: string | null;
  idle_duration_minutes?: number;
  active_orders_count: number;
  rating?: number;
  created_at?: string;
  updated_at?: string;
}

export type DeliveryPaymentMethod = 'COD' | 'PREPAID' | 'CARD_ON_DELIVERY';

export interface DeliveryFormData {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  mapsLinkOrCoords?: string;
  deliveryNotes?: string;
  paymentMethod: DeliveryPaymentMethod;
  selectedRiderId: number | null;
  selectedRiderName: string | null;
  deliveryFee: number;
  estimatedMinutes?: number;
}

export interface CustomerLookupRecord {
  found: boolean;
  customer?: {
    name: string;
    phone: string;
    address: string;
    notes?: string;
    maps_link?: string;
    total_orders?: number;
    last_order_date?: string;
  };
}

export interface DeliveryOrderPayload {
  ticket_id: string;
  order_type: 'DELIVERY';
  cashier_name: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_notes?: string;
  items: Array<{
    product_id: number;
    name?: string;
    quantity: number;
    unit_price: number;
    notes?: string;
  }>;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  payment_method: DeliveryPaymentMethod;
  payment_status: 'PAID' | 'PENDING';
  kitchen_status: 'QUEUED' | 'PREPARING' | 'READY';
  delivery_status: 'ASSIGNED' | 'PENDING_RIDER' | 'OUT_FOR_DELIVERY' | 'DELIVERED';
  assigned_rider_id: number | null;
  rider_name: string | null;
  estimated_minutes?: number;
  picked_up_at?: string | null;
}

