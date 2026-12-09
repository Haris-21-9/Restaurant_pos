import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { fetchLiveAdminNotifications } from '@/lib/notificationsService';
import './SidebarNotificationBadge.css';

interface SidebarNotificationBadgeProps {
  className?: string;
}

export const SidebarNotificationBadge: React.FC<SidebarNotificationBadgeProps> = ({
  className = '',
}) => {
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const loadUnreadCount = useCallback(async () => {
    try {
      const list = await fetchLiveAdminNotifications();
      const unread = list.filter(n => !n.is_read || n.status === 'unread').length;
      setUnreadCount(unread);
    } catch (err) {
      console.error('SidebarNotificationBadge sync error:', err);
    }
  }, []);

  useEffect(() => {
    loadUnreadCount();

    // Supabase Realtime channel subscription
    const channel = supabase
      .channel('admin-sidebar-badge-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          loadUnreadCount();
        }
      )
      .subscribe();

    const handleSync = () => {
      loadUnreadCount();
    };
    window.addEventListener('app:notifications-updated', handleSync);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('app:notifications-updated', handleSync);
    };
  }, [loadUnreadCount]);

  if (unreadCount <= 0) return null;

  return (
    <span 
      className={`sidebar-notification-pill ${className}`}
      aria-label={`${unreadCount} unread notifications`}
    >
      {unreadCount > 99 ? '99+' : unreadCount}
    </span>
  );
};
