'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useNotifications } from '@/context/NotificationContext';
import styles from './NotificationDropdown.module.css';
import {
  Bell,
  AlertTriangle,
  Flame,
  Clock,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Package,
  X,
  CheckCheck,
  KeyRound,
  FileSpreadsheet,
} from 'lucide-react';

interface NotificationDropdownProps {
  onNotificationCountChange?: (count: number) => void;
}

export default function NotificationDropdown({
  onNotificationCountChange,
}: NotificationDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread' | 'delays' | 'requests'>('all');

  const { notifications, unreadCount, dismissNotification, markAllAsRead } = useNotifications();
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync with prop callback if provided
  useEffect(() => {
    if (onNotificationCountChange) {
      onNotificationCountChange(unreadCount);
    }
  }, [unreadCount, onNotificationCountChange]);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Handle single alert dismissal with instant sync
  const handleDismiss = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await dismissNotification(id);
  };

  // Filter list by selected tab
  const filteredNotifications = notifications.filter((item) => {
    const isUnread = !item.isRead;
    const typeUpper = String(item.type || '').toUpperCase();

    if (activeTab === 'unread') return isUnread;
    if (activeTab === 'delays') {
      return typeUpper.includes('DELAY') || typeUpper.includes('KITCHEN');
    }
    if (activeTab === 'requests') {
      return typeUpper.includes('VOID') || typeUpper.includes('DISCOUNT') || typeUpper.includes('ALERT');
    }
    return true;
  });

  const getNotificationIcon = (typeStr: string) => {
    const t = String(typeStr || '').toUpperCase();
    if (t.includes('DELAY') || t.includes('KITCHEN')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconKitchenDelay}`}>
          <Flame className="w-4 h-4 text-rose-500" />
        </div>
      );
    }
    if (t.includes('VOID')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconOrderDelay}`}>
          <KeyRound className="w-4 h-4 text-amber-500" />
        </div>
      );
    }
    if (t.includes('DISCOUNT')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconShiftAlert}`}>
          <ShieldAlert className="w-4 h-4 text-sky-500" />
        </div>
      );
    }
    if (t.includes('INVENTORY')) {
      return (
        <div className={`${styles.iconBox} ${styles.iconOrderDelay}`}>
          <Package className="w-4 h-4 text-purple-500" />
        </div>
      );
    }
    return (
      <div className={`${styles.iconBox} ${styles.iconOrderDelay}`}>
        <AlertTriangle className="w-4 h-4 text-amber-500" />
      </div>
    );
  };

  const formatTimestamp = (dateVal: string | Date | undefined) => {
    if (!dateVal) return 'Just now';
    const date = new Date(dateVal);
    const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className={styles.container} ref={containerRef}>
      {/* Trigger Bell Button */}
      <button
        type="button"
        className={`${styles.bellButton} ${unreadCount > 0 ? styles.bellButtonActive : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Toggle Manager Notifications Menu"
        aria-expanded={isOpen}
      >
        <Bell className="w-5 h-5 transition-transform hover:rotate-12" />
        {unreadCount > 0 && (
          <span className={styles.badge}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Flyout Notification Panel */}
      {isOpen && (
        <div className={styles.dropdown}>
          {/* Header */}
          <div className={styles.header}>
            <div className={styles.titleRow}>
              <span className={styles.title}>Shift Notifications</span>
              {unreadCount > 0 && (
                <span className={styles.unreadCountBadge}>{unreadCount} unread</span>
              )}
            </div>

            {notifications.length > 0 && (
              <button
                type="button"
                className={styles.markAllBtn}
                onClick={markAllAsRead}
                title="Mark all alerts as resolved"
              >
                <CheckCheck className="w-3.5 h-3.5 mr-1 inline" />
                Resolve all
              </button>
            )}
          </div>

          {/* Quick Filter Tabs */}
          <div className={styles.tabsRow}>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'all' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'unread' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('unread')}
            >
              Unread ({unreadCount})
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'delays' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('delays')}
            >
              Delays
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeTab === 'requests' ? styles.tabBtnActive : ''}`}
              onClick={() => setActiveTab('requests')}
            >
              Requests
            </button>
          </div>

          {/* Alerts List */}
          <div className={styles.list}>
            {filteredNotifications.length === 0 ? (
              <div className={styles.emptyState}>
                <CheckCircle2 className="w-8 h-8 text-emerald-500 opacity-90" />
                <span style={{ fontWeight: 650, color: 'var(--text-primary, #0f172a)', fontSize: '0.9rem' }}>
                  All Caught Up!
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary, #64748b)' }}>
                  No pending shift alerts or notifications at this time.
                </span>
              </div>
            ) : (
              filteredNotifications.slice(0, 8).map((item) => {
                const notifId = item.id || item._id || '';
                return (
                  <div
                    key={notifId}
                    className={`${styles.item} ${!item.isRead ? styles.itemUnread : ''}`}
                  >
                    {getNotificationIcon(item.type)}

                    <div className={styles.content}>
                      <div className={styles.itemTitleRow}>
                        <span className={styles.itemTitle}>
                          {item.title || item.station || 'Notification Alert'}
                          {item.tableNumber ? ` • ${item.tableNumber}` : ''}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          {item.is_urgent && (
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: 800,
                                color: '#ef4444',
                                background: 'rgba(239, 68, 68, 0.12)',
                                padding: '1px 5px',
                                borderRadius: '4px',
                              }}
                            >
                              URGENT
                            </span>
                          )}
                          {!item.isRead && <span className={styles.unreadDot} />}
                        </div>
                      </div>
                      <p className={styles.itemMessage}>{item.message}</p>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                        <span className={styles.itemTime}>{formatTimestamp(item.createdAt)}</span>

                        {/* Instant Dismissal / Resolve Button */}
                        <button
                          type="button"
                          onClick={(e) => handleDismiss(notifId, e)}
                          title="Dismiss / Mark Resolved"
                          style={{
                            background: 'rgba(16, 185, 129, 0.1)',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                            color: '#10b981',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px'
                          }}
                        >
                          <CheckCheck style={{ width: 12, height: 12 }} />
                          {item.status === 'resolved' ? 'Resolved' : 'Dismiss'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Link to Dedicated Notifications Page */}
          <div className={styles.footer}>
            <Link
              href="/notifications"
              className={styles.viewAllLink}
              onClick={() => setIsOpen(false)}
            >
              <span>View All Notifications Page</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
