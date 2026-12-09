import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Bell, CheckCheck, ChevronRight, AlertTriangle, Terminal } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { 
  fetchLiveAdminNotifications, 
  markNotificationAsRead, 
  markAllAdminNotificationsAsRead,
  broadcastNotificationSync
} from '@/lib/notificationsService';
import { AdminNotificationRecord } from '../../../../app/notifications/types';
import './NavbarNotificationBell.css';

export const NavbarNotificationBell: React.FC = () => {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [recentNotifications, setRecentNotifications] = useState<AdminNotificationRecord[]>([]);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const loadLiveBadges = useCallback(async () => {
    try {
      const liveList = await fetchLiveAdminNotifications();
      const unreadList = liveList.filter(n => !n.is_read || n.status === 'unread');
      setUnreadCount(unreadList.length);
      setRecentNotifications(liveList.slice(0, 5));
    } catch (err) {
      console.error('NavbarNotificationBell sync error:', err);
    }
  }, []);

  useEffect(() => {
    loadLiveBadges();

    // Supabase Realtime channel subscription
    const channel = supabase
      .channel('admin-navbar-bell-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          loadLiveBadges();
        }
      )
      .subscribe();

    // Custom sync event
    const handleSync = () => {
      loadLiveBadges();
    };
    window.addEventListener('app:notifications-updated', handleSync);

    // Outside click listener
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('app:notifications-updated', handleSync);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [loadLiveBadges]);

  const handleMarkAsRead = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await markNotificationAsRead(id);
    setRecentNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
    broadcastNotificationSync();
  };

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await markAllAdminNotificationsAsRead();
    setRecentNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
    broadcastNotificationSync();
  };

  const handleNavigateToAll = () => {
    setIsOpen(false);
    navigate({ to: '/notifications' });
  };

  return (
    <div className="navbar-bell-container" ref={dropdownRef}>
      <button
        type="button"
        className="navbar-bell-btn"
        onClick={() => setIsOpen(prev => !prev)}
        aria-label={`${unreadCount} unread notifications`}
        aria-expanded={isOpen}
      >
        <Bell className="navbar-bell-icon" />
        {unreadCount > 0 && (
          <span className="navbar-bell-badge" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="navbar-bell-dropdown" role="menu">
          {/* Dropdown Header */}
          <div className="navbar-bell-dropdown-header">
            <div className="flex items-center gap-2">
              <span className="navbar-bell-dropdown-title">Notifications</span>
              {unreadCount > 0 ? (
                <span className="navbar-bell-pill-danger">{unreadCount} new</span>
              ) : (
                <span className="navbar-bell-pill-success">All read</span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                className="navbar-bell-mark-all"
                onClick={handleMarkAllRead}
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5 mr-1" />
                Mark all read
              </button>
            )}
          </div>

          {/* Notifications Items */}
          <div className="navbar-bell-dropdown-list">
            {recentNotifications.length === 0 ? (
              <div className="navbar-bell-dropdown-empty">
                <Bell className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-1" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">All clear!</p>
                <p className="text-[11px] text-slate-500">No active system alerts.</p>
              </div>
            ) : (
              recentNotifications.map(item => (
                <div
                  key={item.id}
                  className={`navbar-bell-item ${!item.is_read ? 'unread' : ''}`}
                  onClick={() => {
                    if (!item.is_read) {
                      markNotificationAsRead(item.id);
                      broadcastNotificationSync();
                    }
                    handleNavigateToAll();
                  }}
                  role="menuitem"
                >
                  <div className={`navbar-bell-item-icon ${item.is_urgent ? 'urgent' : ''}`}>
                    {item.is_urgent ? <AlertTriangle className="w-3.5 h-3.5" /> : <Terminal className="w-3.5 h-3.5" />}
                  </div>
                  <div className="navbar-bell-item-content">
                    <div className="flex items-center justify-between">
                      <span className="navbar-bell-item-title">{item.title}</span>
                      <span className="navbar-bell-item-time">
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="navbar-bell-item-desc">{item.message}</p>
                    <div className="navbar-bell-item-footer">
                      <span className="navbar-bell-item-tag">{item.origin_terminal}</span>
                      {!item.is_read && (
                        <button
                          type="button"
                          className="navbar-bell-item-mark-read"
                          onClick={(e) => handleMarkAsRead(e, item.id)}
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Dropdown Footer */}
          <div className="navbar-bell-dropdown-footer">
            <button
              type="button"
              className="navbar-bell-view-all-btn"
              onClick={handleNavigateToAll}
            >
              <span>View all notifications</span>
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
