'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

export interface NotificationItem {
  id: string;
  _id?: string;
  origin_terminal?: string; // 'SYSTEM' | 'POS' | 'KDS' | 'DELIVERY'
  target_role?: string; // 'MANAGER' | 'ALL'
  category?: string; // 'SHIFT_EXCEPTION' | 'DELIVERY_ISSUE' | 'KITCHEN_DELAY' | 'VOID_REQUEST' | 'DISCOUNT_REQUEST' | 'INVENTORY_ALERT'
  type: string;
  title: string;
  message: string;
  reference_id?: string | null;
  employee_name?: string | null;
  is_urgent?: boolean;
  station?: string;
  tableNumber?: string;
  table_number?: string;
  ticketId?: string;
  ticket_id?: string;
  isRead: boolean;
  is_read?: boolean;
  status: 'pending' | 'resolved' | 'dismissed' | string;
  createdAt: string;
  created_at?: string;
  resolvedAt?: string | null;
  resolved_at?: string | null;
  resolvedBy?: string | null;
  resolved_by?: string | null;
}

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  urgentCount: number;
  isLoading: boolean;
  dismissNotification: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  playNotificationTone: (isUrgent?: boolean) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

function playNotificationChime(isUrgent = false) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const now = ctx.currentTime;
    if (isUrgent) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(784, now); // G5
      osc.frequency.setValueAtTime(1046.5, now + 0.12); // C6
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.09); // E5
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch {
    // Ignore autoplay or audio policy blocks
  }
}

export function normalizeNotification(raw: Record<string, unknown>): NotificationItem {
  const isRead = Boolean(raw.is_read ?? raw.isRead ?? false);
  const status = String(raw.status || (isRead ? 'resolved' : 'pending'));
  const createdAt = String(raw.created_at || raw.createdAt || new Date().toISOString());

  const originTerminal = String(raw.origin_terminal || 'SYSTEM');
  const targetRole = String(raw.target_role || 'MANAGER');
  const category = String(raw.category || raw.type || 'OPERATIONAL_ALERT');
  const employeeName = raw.employee_name ? String(raw.employee_name) : undefined;
  const referenceId = raw.reference_id ? String(raw.reference_id) : undefined;
  const isUrgent = Boolean(raw.is_urgent || false);

  const fallbackTitle =
    category === 'SHIFT_EXCEPTION'
      ? `Shift Alert: ${employeeName || 'Staff Member'}`
      : category === 'DELIVERY_ISSUE'
      ? `Delivery Alert: ${employeeName || 'Rider'}`
      : category === 'VOID_REQUEST'
      ? `Void Request: ${raw.table_number || raw.station || 'Station'}`
      : category === 'KITCHEN_DELAY'
      ? `Kitchen Prep Delay: ${raw.station || 'Kitchen'}`
      : String(raw.title || raw.station || 'Shift Notification');

  const title = String(raw.title || fallbackTitle);
  const message = String(raw.message || '');

  return {
    id: String(raw.id || raw._id || ''),
    _id: String(raw.id || raw._id || ''),
    origin_terminal: originTerminal,
    target_role: targetRole,
    category,
    type: category,
    title,
    message,
    reference_id: referenceId,
    employee_name: employeeName,
    is_urgent: isUrgent,
    station: String(raw.station || originTerminal || 'Main Station'),
    tableNumber: String(raw.table_number || raw.tableNumber || ''),
    table_number: String(raw.table_number || raw.tableNumber || ''),
    ticketId: String(raw.ticket_id || raw.ticketId || referenceId || ''),
    ticket_id: String(raw.ticket_id || raw.ticketId || referenceId || ''),
    isRead,
    is_read: isRead,
    status,
    createdAt,
    created_at: createdAt,
    resolvedAt: raw.resolved_at ? String(raw.resolved_at) : null,
    resolved_at: raw.resolved_at ? String(raw.resolved_at) : null,
    resolvedBy: raw.resolved_by ? String(raw.resolved_by) : null,
    resolved_by: raw.resolved_by ? String(raw.resolved_by) : null,
  };
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Fetch initial notifications via server route handler (avoids browser 401 permissions errors)
  const fetchNotificationsFromSupabase = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?unread=true');
      if (res.ok) {
        const json = await res.json();
        const rawList = Array.isArray(json.notifications)
          ? json.notifications
          : Array.isArray(json.data)
            ? json.data
            : [];

        const normalized = rawList.map((d: Record<string, unknown>) => normalizeNotification(d));
        setNotifications(normalized);
        setIsLoading(false);
        return;
      }
    } catch (err) {
      console.warn('[NotificationContext] Fetch error:', err);
    }

    setNotifications([]);
    setIsLoading(false);
  }, []);

  // Real-time Supabase postgres_changes subscription
  useEffect(() => {
    fetchNotificationsFromSupabase();

    if (!isSupabaseConfigured || typeof window === 'undefined') {
      return;
    }

    const channelName = `realtime_notifications_${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        (payload) => {
          const eventType = payload.eventType;
          const newRecord = payload.new as Record<string, unknown> | null;
          const oldRecord = payload.old as Record<string, unknown> | null;

          if (eventType === 'INSERT' && newRecord) {
            const normalized = normalizeNotification(newRecord);
            // Route only if intended for MANAGER or ALL
            const target = (normalized.target_role || 'MANAGER').toUpperCase();
            if (target === 'MANAGER' || target === 'ALL') {
              if (normalized.status === 'pending') {
                setNotifications((prev) => [normalized, ...prev.filter((n) => n.id !== normalized.id)]);
                playNotificationChime(Boolean(normalized.is_urgent));
              }
            }
          } else if (eventType === 'UPDATE' && newRecord) {
            const normalized = normalizeNotification(newRecord);
            // If resolved or marked read, immediately remove from active list
            if (normalized.isRead || normalized.status === 'resolved' || normalized.status === 'dismissed') {
              setNotifications((prev) => prev.filter((n) => n.id !== normalized.id));
            } else {
              setNotifications((prev) =>
                prev.map((n) => (n.id === normalized.id ? normalized : n))
              );
            }
          } else if (eventType === 'DELETE' && oldRecord) {
            const deletedId = String(oldRecord.id);
            setNotifications((prev) => prev.filter((n) => n.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch {
        // teardown
      }
    };
  }, [fetchNotificationsFromSupabase]);

  // Instant Single Alert Dismissal with Realtime Sync
  const dismissNotification = useCallback(async (id: string) => {
    // 1. Optimistic instant removal from UI
    setNotifications((prev) => prev.filter((item) => item.id !== id && item._id !== id));

    // 2. Persist update to Backend Route & Supabase
    try {
      await fetch(`/api/notifications/${id}/dismiss`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      // Fallback direct Supabase update
      if (isSupabaseConfigured) {
        supabase
          .from('notifications')
          .update({
            is_read: true,
            status: 'resolved',
            resolved_at: new Date().toISOString(),
          })
          .eq('id', id)
          .then(({ error }) => {
            if (error) {
              supabase.from('notifications').update({ is_read: true }).eq('id', id);
            }
          });
      }
    }
  }, []);

  // Mark all alerts as read / resolved
  const markAllAsRead = useCallback(async () => {
    // 1. Instant optimistic clear
    setNotifications([]);

    // 2. Server-side persistence via route handler
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      // Direct Supabase fallback
      if (isSupabaseConfigured) {
        supabase
          .from('notifications')
          .update({
            is_read: true,
            status: 'resolved',
            resolved_at: new Date().toISOString(),
          })
          .eq('is_read', false)
          .then(({ error }) => {
            if (error) {
              supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
            }
          });
      }
    }
  }, []);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.isRead && n.status === 'pending').length;
  }, [notifications]);

  const urgentCount = useMemo(() => {
    return notifications.filter((n) => !n.isRead && n.status === 'pending' && n.is_urgent).length;
  }, [notifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        urgentCount,
        isLoading,
        dismissNotification,
        markAllAsRead,
        refreshNotifications: fetchNotificationsFromSupabase,
        playNotificationTone: playNotificationChime,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
