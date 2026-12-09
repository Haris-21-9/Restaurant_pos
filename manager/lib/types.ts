export interface BrandSettings {
  app_name?: string;
  restaurant_name?: string;
  restaurantName?: string;
  name?: string;
  manager_brand_name?: string;
  kitchen_brand_name?: string;
  kds_brand_name?: string;
  pos_brand_name?: string;
  login_brand_name?: string;
  manager_logo?: string;
  logo_url: string;
  logo?: string;
  restaurantLogo?: string;
  app_logo?: string;
  favicon_url: string;
  favicon?: string;
  app_favicon?: string;
  tagline?: string;
  theme_color?: string;
  table_count?: number;
  currency?: string;
  currency_symbol?: string;
  tax_rate?: string | number;
  isBackendConnected?: boolean;
}

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
  station?: 'Grill' | 'Sauté' | 'Fryer' | 'Cold Larder' | 'Bar' | 'Pastry';
  isCompleted?: boolean;
}

export type OrderStatus = 'in_prep' | 'ready' | 'delayed' | 'overridden' | 'completed' | 'cancelled';
export type UrgencyLevel = 'normal' | 'warning' | 'critical';

export interface OrderTicketType {
  id: string;
  orderNumber: string;
  tableNumber: string;
  cashierName: string;
  serverName?: string;
  orderType: 'Dine-In' | 'Takeout' | 'Bar' | 'VIP Booth';
  createdAt: string; // ISO string
  elapsedMinutes: number;
  status: OrderStatus;
  urgency: UrgencyLevel;
  items: OrderItem[];
  totalAmount: number;
  specialInstructions?: string;
  isOverridden?: boolean;
  overrideReason?: string;
  paxCount?: number;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Cashier' | 'Head Chef' | 'Line Cook' | 'Bartender' | 'Floor Server' | 'Sous Chef' | 'Manager' | string;
  shiftStart: string; // HH:mm format or timestamp
  shiftDuration: string; // e.g. "5h 24m"
  status: 'active' | 'break' | 'overtime' | string;
  assignedStation: string;
  avatar: string;
  ordersHandledToday: number;
  employeeCode?: string;
  email?: string;
  phone?: string;
  department?: string;
  shiftHours?: number;
  days?: number;
  shiftTiming?: string;
  shiftDurationFormatted?: string;
}

export interface ManagerProfile {
  id?: number | string;
  name: string;
  role: string;
  avatar: string;
  email?: string;
  phone?: string;
  employeeCode?: string;
  department?: string;
  shiftTiming?: string;
  password?: string;
  status?: string;
  isOnline: boolean;
  shiftDuration: string;
  accessLevel: 'SuperManager' | 'OperationsLead' | 'Manager' | string;
  activeAlertsCount: number;
}

export type NotificationCategory =
  | 'SHIFT_EXCEPTION'
  | 'DELIVERY_ISSUE'
  | 'KITCHEN_DELAY'
  | 'VOID_REQUEST'
  | 'DISCOUNT_REQUEST'
  | 'INVENTORY_ALERT'
  | 'TABLE_CALL'
  | 'OPERATIONAL_ALERT'
  | string;

export interface SystemNotification {
  id: string;
  origin_terminal?: string; // 'SYSTEM' | 'POS' | 'KDS' | 'DELIVERY'
  target_role?: string; // 'MANAGER' | 'ALL'
  category?: NotificationCategory;
  type?: string;
  title: string;
  message: string;
  reference_id?: string | null;
  employee_name?: string | null;
  is_urgent?: boolean;
  station?: string | null;
  table_number?: string | null;
  ticket_id?: string | null;
  is_read: boolean;
  status: 'pending' | 'resolved' | 'dismissed' | string;
  created_at: string;
  resolved_at?: string | null;
  resolved_by?: string | null;
  metadata?: Record<string, any> | null;
}

export type TerminalTodoCategory =
  | 'CASH_DROP'
  | 'VOID_AUDIT'
  | 'STOCK_86_CHECK'
  | 'PREP_BOTTLENECK'
  | 'UNCLAIMED_DELIVERY'
  | 'FAILED_DROP'
  | 'COD_HANDOVER'
  | 'SHIFT_AUDIT'
  | 'TERMINAL_ISSUE'
  | 'FLOOR_CHECKLIST'
  | 'CUSTOM_TASK';

export type TerminalTodoPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TerminalTodoStatus = 'pending' | 'in_progress' | 'completed';

export type TerminalSource = 'ADMIN' | 'MANAGER' | 'POS' | 'KITCHEN' | 'DELIVERY' | 'SYSTEM';

export type TerminalTarget = 'ADMIN' | 'MANAGER' | 'POS' | 'KITCHEN' | 'DELIVERY' | 'ALL';

export interface TerminalTodo {
  id: string;
  title: string;
  description?: string | null;
  source_terminal: TerminalSource;
  target_terminal: TerminalTarget;
  category: TerminalTodoCategory;
  priority: TerminalTodoPriority;
  status: TerminalTodoStatus;
  reference_id?: string | null;
  assigned_to_name?: string | null;
  created_by_name: string;
  due_time?: string | null;
  metadata?: Record<string, any> | null;
  created_at: string;
  completed_at?: string | null;
  completed_by?: string | null;
}

