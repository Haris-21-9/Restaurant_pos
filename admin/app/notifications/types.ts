export type OriginTerminal =
  | "POS"
  | "KITCHEN"
  | "DELIVERY"
  | "MANAGER"
  | "ADMIN"
  | "SYSTEM";

export type TargetRole = "ADMIN" | "MANAGER" | "ALL";

export type NotificationCategory =
  | "SYSTEM_ERROR"
  | "TERMINAL_ISSUE"
  | "VOID_REQUEST"
  | "INVENTORY_ALERT"
  | "SHIFT_EXCEPTION"
  | "DELIVERY_ISSUE"
  | "KITCHEN_DELAY"
  | "GENERAL";

export type NotificationStatus = "unread" | "read" | "resolved";

export interface AdminNotificationRecord {
  id: string;
  origin_terminal: OriginTerminal;
  target_role: TargetRole;
  category: NotificationCategory;
  title: string;
  message: string;
  reference_id?: string | null;
  employee_name?: string | null;
  is_urgent: boolean;
  is_read: boolean;
  status: NotificationStatus;
  metadata?: Record<string, any> | null;
  created_at: string;
  resolved_at?: string | null;
  resolved_by?: string | null;
}

export interface NotificationFilterState {
  category: string; // "ALL" or specific category
  originTerminal: string; // "ALL" or specific terminal
  status?: "all" | "unread" | "urgent" | "resolved";
  activeTab?: "all" | "unread" | "urgent" | "resolved";
  searchQuery: string;
}
