import { supabase, isSupabaseEnabled } from "@/lib/supabase";
import { API_BASE, isBackendOnline, markBackendOffline, markBackendOnline } from "@/lib/circuitBreaker";
import { AdminNotificationRecord } from "../../app/notifications/types";

export const NOTIFICATIONS_SYNC_EVENT = "notifications-sync";

export interface NotificationsSyncDetail {
  unreadCount: number;
  totalCount: number;
}

export function broadcastNotificationSync(unreadCount?: number, totalCount?: number) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<NotificationsSyncDetail>(NOTIFICATIONS_SYNC_EVENT, {
        detail: { unreadCount: unreadCount ?? 0, totalCount: totalCount ?? 0 },
      }),
    );
    window.dispatchEvent(new Event("app:notifications-updated"));
  }
}

function getAuthHeaders(): Record<string, string> {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("auth_token") ||
        localStorage.getItem("token") ||
        localStorage.getItem("multani_token")
      : null;
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeNotificationRow(row: any): AdminNotificationRecord {
  let metadata: Record<string, any> = {};
  if (typeof row.metadata === "string") {
    try {
      metadata = JSON.parse(row.metadata);
    } catch {
      metadata = {};
    }
  } else if (row.metadata && typeof row.metadata === "object") {
    metadata = row.metadata;
  }

  return {
    id: String(row.id),
    origin_terminal: (row.origin_terminal || row.source || "SYSTEM").toUpperCase() as any,
    target_role: (row.target_role || "ADMIN").toUpperCase() as any,
    category: (row.category || row.type || "GENERAL").toUpperCase() as any,
    title: row.title || "System Alert",
    message: row.message || "",
    reference_id: row.reference_id || metadata["order_number"] || row.ticket_id || null,
    employee_name: row.employee_name || metadata["name"] || null,
    is_urgent: Boolean(row.is_urgent || row.urgency === "critical"),
    is_read: Boolean(row.is_read),
    status: row.status || (row.is_read ? "read" : "unread"),
    metadata,
    created_at: row.created_at || new Date().toISOString(),
    resolved_at: row.resolved_at || null,
    resolved_by: row.resolved_by || null,
  };
}

/**
 * Fetch live notifications from Backend API first, with Supabase fallback only when enabled
 */
export async function fetchLiveAdminNotifications(): Promise<AdminNotificationRecord[]> {
  if (typeof window !== "undefined" && (await isBackendOnline())) {
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        markBackendOnline();
        const json = await res.json();
        const rows = Array.isArray(json)
          ? json
          : Array.isArray(json?.notifications)
            ? json.notifications
            : Array.isArray(json?.alerts)
              ? json.alerts
              : [];
        return rows.map(normalizeNotificationRow);
      }
    } catch {
      markBackendOffline();
    }
  }

  if (!isSupabaseEnabled()) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .in("target_role", ["ADMIN", "ALL", "admin", "all"])
      .order("created_at", { ascending: false });

    if (error) {
      return [];
    }

    return (data || []).map(normalizeNotificationRow);
  } catch {
    return [];
  }
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(id: string): Promise<boolean> {
  if (typeof window !== "undefined" && (await isBackendOnline())) {
    try {
      const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
        method: "PATCH",
        headers: getAuthHeaders(),
      });
      if (res.ok) return true;
    } catch {
      // fall through
    }
  }

  if (!isSupabaseEnabled()) return true;

  try {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, status: "read" })
      .eq("id", id);
    return !error;
  } catch {
    return false;
  }
}

/**
 * Mark a single notification as unread
 */
export async function markNotificationAsUnread(id: string): Promise<boolean> {
  if (!isSupabaseEnabled()) return true;

  try {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: false, status: "unread" })
      .eq("id", id);
    return !error;
  } catch {
    return false;
  }
}

/**
 * Mark notification as resolved
 */
export async function resolveNotificationRecord(id: string): Promise<boolean> {
  if (typeof window !== "undefined" && (await isBackendOnline())) {
    await markNotificationAsRead(id);
  }

  if (!isSupabaseEnabled()) return true;

  try {
    const { error } = await supabase
      .from("notifications")
      .update({
        status: "resolved",
        is_read: true,
        resolved_at: new Date().toISOString(),
      })
      .eq("id", id);
    return !error;
  } catch {
    return false;
  }
}

/**
 * Mark all admin notifications as read
 */
export async function markAllAdminNotificationsAsRead(): Promise<boolean> {
  if (typeof window !== "undefined" && (await isBackendOnline())) {
    try {
      const res = await fetch(`${API_BASE}/notifications/mark-all-read`, {
        method: "POST",
        headers: getAuthHeaders(),
      });
      if (res.ok) return true;
    } catch {
      // fall through
    }
  }

  if (!isSupabaseEnabled()) return true;

  try {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, status: "read" })
      .in("target_role", ["ADMIN", "ALL", "admin", "all"])
      .eq("is_read", false);
    return !error;
  } catch {
    return false;
  }
}

/**
 * Delete a single notification permanently
 */
export async function deleteNotificationRecord(id: string): Promise<boolean> {
  if (!isSupabaseEnabled()) return true;

  try {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    return !error;
  } catch {
    return false;
  }
}

/**
 * Permanently purge all admin notifications
 */
export async function clearAllAdminNotifications(): Promise<boolean> {
  if (!isSupabaseEnabled()) return true;

  try {
    const { error } = await supabase
      .from("notifications")
      .delete()
      .in("target_role", ["ADMIN", "ALL", "admin", "all"]);
    return !error;
  } catch {
    return false;
  }
}
